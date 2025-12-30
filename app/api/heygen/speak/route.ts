import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Send text to an active LiveAvatar session
export async function POST(request: NextRequest) {
  try {
    const { session_id, text } = await request.json()

    if (!session_id || !text) {
      return NextResponse.json(
        { error: 'Session ID and text are required' },
        { status: 400 }
      )
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // Try LiveAvatar API endpoint for sending text to active session
    // Based on LiveAvatar API patterns, try different possible endpoints
    const possibleEndpoints = [
      `https://api.liveavatar.com/v1/sessions/${session_id}/speak`,
      `https://api.liveavatar.com/v1/sessions/${session_id}/text`,
      `https://api.liveavatar.com/v1/sessions/${session_id}/message`,
      `https://api.liveavatar.com/v1/sessions/${session_id}/send-text`,
    ]

    for (const endpoint of possibleEndpoints) {
      try {
        console.log(`Trying LiveAvatar endpoint: ${endpoint}`)
        const response = await axios.post(
          endpoint,
          { text: text },
          {
            headers: {
              'X-API-KEY': process.env.HEYGEN_API_KEY,
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
          }
        )

        // If successful, return the response
        console.log(`Successfully sent text via ${endpoint}`)
        return NextResponse.json({
          success: true,
          message: 'Text sent to avatar successfully',
          session_id: session_id,
          text: text,
          data: response.data,
        })
      } catch (endpointError: any) {
        // If 404, try next endpoint
        if (endpointError.response?.status === 404) {
          console.log(`Endpoint ${endpoint} not found, trying next...`)
          continue
        }
        // If other error, log and try next
        console.warn(`Error with endpoint ${endpoint}:`, endpointError.response?.status, endpointError.response?.data)
        continue
      }
    }

    // If all endpoints failed, return info that WebRTC might be needed
    return NextResponse.json({
      success: false,
      message: 'No API endpoint found for sending text. Text should be sent via WebRTC data channel.',
      session_id: session_id,
      text: text,
      note: 'LiveAvatar may require sending text via WebRTC data channel. The frontend will attempt this automatically.',
    }, { status: 404 })
  } catch (error: any) {
    console.error('LiveAvatar Speak API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to send text to avatar'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

