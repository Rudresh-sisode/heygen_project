import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Create a context for the avatar persona
// Reference: https://docs.liveavatar.com/reference/create_context_v1_contexts_post
export async function POST(request: NextRequest) {
  try {
    const { name, system_prompt, first_message } = await request.json()

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // LiveAvatar API endpoint for creating context
    const liveAvatarApiUrl = 'https://api.liveavatar.com/v1/contexts'

    // LiveAvatar requires 'name', 'prompt', and 'opening_text' fields
    const requestBody: any = {
      name: name || 'AI Assistant Context',
      prompt: system_prompt || 'You are a helpful AI assistant. Keep your responses concise and natural for voice conversation.',
      opening_text: first_message || 'Hello! How can I help you today?',
    }

    const response = await axios.post(liveAvatarApiUrl, requestBody, {
      headers: {
        'X-API-KEY': process.env.HEYGEN_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })

    // LiveAvatar returns { code: 100, data: { id: "...", ... } }
    const responseData = response.data.data || response.data
    
    return NextResponse.json({
      context_id: responseData.id || responseData.context_id,
      id: responseData.id,
      context: responseData,
    })
  } catch (error: any) {
    console.error('LiveAvatar Create Context API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to create context'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

// List user contexts
export async function GET(request: NextRequest) {
  try {
    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    const liveAvatarApiUrl = 'https://api.liveavatar.com/v1/contexts'

    const response = await axios.get(liveAvatarApiUrl, {
      headers: {
        'X-API-KEY': process.env.HEYGEN_API_KEY,
        'Accept': 'application/json',
      },
    })

    // LiveAvatar returns { code: 100, data: { results: [...] } }
    const responseData = response.data.data || response.data
    const contexts = responseData.results || responseData || []

    return NextResponse.json({
      contexts: contexts,
      count: responseData.count || contexts.length,
    })
  } catch (error: any) {
    console.error('LiveAvatar List Contexts API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to list contexts'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

