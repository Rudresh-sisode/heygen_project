import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// This endpoint automatically creates a session if needed and sends text to avatar
// LiveAvatar uses session-based approach with WebRTC for real-time streaming
export async function POST(request: NextRequest) {
  try {
    const { text, session_token } = await request.json()

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      )
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    if (!process.env.HEYGEN_AVATAR_ID) {
      return NextResponse.json(
        { error: 'Avatar ID is not configured' },
        { status: 500 }
      )
    }

    let activeSessionToken = session_token

    // If no session token provided, create one automatically
    if (!activeSessionToken) {
      try {
        console.log('Creating new session token...')
        
        // First, create or get a context (required for FULL mode)
        let contextId: string | undefined = process.env.HEYGEN_CONTEXT_ID
        let contextErrorDetails: any = null
        
        if (!contextId) {
          try {
            console.log('Creating context for avatar persona...')
            const contextResponse = await axios.post(
              'https://api.liveavatar.com/v1/contexts',
              {
                name: 'AI Voice Agent Context',
                prompt: 'You are a helpful AI assistant. Keep your responses concise and natural for voice conversation.',
                opening_text: '', // Empty to avoid automatic greeting - we'll send text manually
              },
              {
                headers: {
                  'X-API-KEY': process.env.HEYGEN_API_KEY,
                  'Accept': 'application/json',
                  'Content-Type': 'application/json',
                },
              }
            )
            // Extract context ID from response - LiveAvatar returns { code: 100, data: { id: "..." } }
            const responseData = contextResponse.data.data || contextResponse.data
            contextId = responseData.id || responseData.context_id
            console.log('Context created successfully:', contextId)
          } catch (contextError: any) {
            contextErrorDetails = contextError.response?.data || contextError.message
            console.error('Context creation failed:', contextErrorDetails)
            
            // Check if error is because context already exists
            const errorData = contextError.response?.data
            const errorMessage = errorData?.data?.[0]?.message || errorData?.message || ''
            
            if (errorMessage.includes('already exists') || errorMessage.includes('duplicate')) {
              console.log('Context with this name already exists, trying to find it...')
            }
            
            // If context creation fails, try to list existing contexts
            console.log('Trying to list existing contexts...')
            try {
              const listContextsResponse = await axios.get(
                'https://api.liveavatar.com/v1/contexts',
                {
                  headers: {
                    'X-API-KEY': process.env.HEYGEN_API_KEY,
                    'Accept': 'application/json',
                  },
                }
              )
              
              // LiveAvatar returns { code: 100, data: { results: [...] } }
              const responseData = listContextsResponse.data.data || listContextsResponse.data
              const contexts = responseData.results || responseData || []
              console.log('Found contexts:', contexts.length)
              
              if (contexts.length > 0) {
                // Use the first context or find one with matching name
                const matchingContext = contexts.find((ctx: any) => 
                  ctx.name === 'AI Voice Agent Context'
                ) || contexts[0]
                
                contextId = matchingContext.id || matchingContext.context_id
                console.log('Using existing context:', contextId, matchingContext.name)
              } else {
                console.log('No existing contexts found')
              }
            } catch (listError: any) {
              console.error('Failed to list contexts:', listError.response?.data || listError.message)
              contextErrorDetails = listError.response?.data || listError.message
            }
          }
        }

        // If we have a context, use FULL mode
        if (contextId) {
          // Create the session token with the context (FULL mode)
          console.log('Creating session with FULL mode and context:', contextId)
          const sessionResponse = await axios.post(
            'https://api.liveavatar.com/v1/sessions/token',
            {
              mode: 'FULL',
              avatar_id: process.env.HEYGEN_AVATAR_ID,
              avatar_persona: {
                voice_id: process.env.HEYGEN_VOICE_ID || '1bd001e7e50f421d891986aad5158bc8', // Use env variable or default
                context_id: contextId, // Required for FULL mode
                language: 'en',
              },
            },
            {
              headers: {
                'X-API-KEY': process.env.HEYGEN_API_KEY,
                'Accept': 'application/json',
                'Content-Type': 'application/json',
              },
            }
          )
          
          // Extract session token from response - LiveAvatar returns { code: 100, data: { session_token: "..." } }
          const sessionData = sessionResponse.data.data || sessionResponse.data
          activeSessionToken = sessionData.session_token || sessionData.token
          
          if (!activeSessionToken) {
            console.error('Session token not found in response:', sessionResponse.data)
            throw new Error('Session token not found in API response')
          }
          
          console.log('Session token created with FULL mode:', activeSessionToken?.substring(0, 20) + '...')
        } else {
          // CUSTOM mode requires LiveKit credentials which we don't have
          // So we must have a context for FULL mode
          return NextResponse.json(
            {
              error: 'Context required for session creation',
              details: 'FULL mode requires a context_id, and context creation failed. CUSTOM mode requires LiveKit credentials.',
              context_creation_error: contextErrorDetails,
              troubleshooting: [
                '1. Create a context manually using: POST /api/heygen/context',
                '2. The context endpoint now uses correct fields: "prompt" and "opening_text"',
                '3. Or set HEYGEN_CONTEXT_ID in your .env.local file if you have an existing context',
                '4. Check your API key has permission to create contexts',
              ],
              example_context_request: {
                name: 'AI Voice Agent Context',
                prompt: 'You are a helpful AI assistant.',
                opening_text: 'Hello! How can I help you today?',
              },
            },
            { status: 422 }
          )
        }
      } catch (sessionError: any) {
        console.error('Failed to create session:', sessionError.response?.data || sessionError.message)
        
        // Provide helpful error messages
        const errorData = sessionError.response?.data || {}
        const errorCode = errorData.code
        const errorMessage = errorData.message || sessionError.message

        if (errorCode === 4001 || sessionError.response?.status === 401) {
          return NextResponse.json(
            {
              error: 'Invalid API Key',
              message: 'Your LiveAvatar API key is invalid or not configured correctly.',
              instructions: [
                '1. Go to https://app.liveavatar.com/developers',
                '2. Copy your API key from the Developers section',
                '3. Add it to your .env.local file: HEYGEN_API_KEY=your_api_key',
                '4. Restart your development server (npm run dev)',
                '5. Make sure you\'re using a LiveAvatar API key (not an old HeyGen key)',
              ],
              help_endpoint: '/api/heygen/avatars - Use this to list available avatars and verify your API key',
            },
            { status: 401 }
          )
        }

        return NextResponse.json(
          {
            error: 'Failed to create session',
            details: errorMessage,
            code: errorCode,
            note: 'Please verify your LiveAvatar API key and avatar ID are correct. Visit /api/heygen/avatars to list available avatars.',
          },
          { status: sessionError.response?.status || 500 }
        )
      }
    }

    // Start the session to get LiveKit connection details
    // LiveAvatar returns { code: 100, data: { session_id, livekit_url, livekit_client_token, ... } }
    try {
      console.log('Starting session with token...')
      const startResponse = await axios.post(
        'https://api.liveavatar.com/v1/sessions/start',
        {},
        {
          headers: {
            'Authorization': `Bearer ${activeSessionToken}`,
            'Accept': 'application/json',
          },
        }
      )

      // Extract data from LiveAvatar response structure
      const startData = startResponse.data.data || startResponse.data
      const sessionId = startData.session_id
      const livekitUrl = startData.livekit_url
      const livekitToken = startData.livekit_client_token

      console.log('Session started:', sessionId)

      // Note: LiveAvatar uses WebRTC streaming via LiveKit
      // To send text to the avatar, you would need to:
      // 1. Connect to LiveKit using livekit_url and livekit_client_token
      // 2. Send text via WebRTC connection
      // 3. Receive video stream from the avatar
      
      // For now, return the connection details
      // The frontend would need LiveKit client to actually stream
      // Check if LiveAvatar provides an embed URL (iframe option)
      const embedUrl = startData.embed_url || startData.iframe_url || startData.url

      return NextResponse.json({
        success: true,
        message: 'Session started successfully',
        session_id: sessionId,
        livekit_url: livekitUrl,
        livekit_client_token: livekitToken,
        ws_url: startData.ws_url,
        embed_url: embedUrl, // Iframe embed URL if available
        max_session_duration: startData.max_session_duration,
        text: text,
        note: embedUrl 
          ? 'LiveAvatar provides both WebRTC streaming and iframe embed options. Use embed_url for simpler iframe integration, or livekit_url for WebRTC streaming.'
          : 'LiveAvatar uses WebRTC streaming. To make the avatar speak, connect to LiveKit and send the text via WebRTC.',
        instructions: embedUrl 
          ? [
              'Option 1: Use iframe embed (simpler) - Use the embed_url in an iframe',
              'Option 2: Use WebRTC streaming - Connect to LiveKit using livekit_url and livekit_client_token',
            ]
          : [
              '1. Connect to LiveKit using livekit_url and livekit_client_token',
              '2. Send text to the avatar via WebRTC connection',
              '3. Receive and display the video stream',
            ],
      })
    } catch (startError: any) {
      console.error('Failed to start session:', startError.response?.data || startError.message)
      
      const errorData = startError.response?.data || {}
      const errorCode = errorData.code
      const errorMessage = errorData.data?.message || errorData.message || startError.message

      // Handle specific error codes
      if (errorCode === 4033 || errorMessage.includes('No credits available') || errorMessage.includes('credits')) {
        return NextResponse.json({
          success: false,
          error: 'No Credits Available',
          details: 'Your LiveAvatar account has run out of credits. Please add credits to continue using the service.',
          code: errorCode,
          troubleshooting: [
            '1. Visit https://app.liveavatar.com to check your account credits',
            '2. Add credits to your LiveAvatar account',
            '3. Check your subscription/pricing plan',
            '4. Free tier may have limited credits - check your usage',
          ],
          help_url: 'https://app.liveavatar.com',
        }, { status: 402 }) // 402 Payment Required
      }

      return NextResponse.json({
        success: false,
        error: 'Failed to start session',
        details: errorMessage,
        code: errorCode,
        session_token: activeSessionToken,
        note: 'LiveAvatar requires WebRTC connection via LiveKit for real-time streaming. For static video generation, check LiveAvatar documentation for video generation endpoints.',
      }, { status: startError.response?.status || 500 })
    }
  } catch (error: any) {
    console.error('LiveAvatar API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to process avatar request'
    
    return NextResponse.json(
      { 
        error: errorMessage,
        note: 'LiveAvatar uses session-based WebRTC streaming. For static video generation, you may need to check LiveAvatar documentation for video generation endpoints or use the LiveKit client for streaming.'
      },
      { status: error.response?.status || 500 }
    )
  }
}

