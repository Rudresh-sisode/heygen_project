import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Start a LiveAvatar session
export async function POST(request: NextRequest) {
  try {
    const { session_token } = await request.json()

    if (!session_token) {
      return NextResponse.json(
        { error: 'Session token is required' },
        { status: 400 }
      )
    }

    // LiveAvatar API endpoint for starting session
    const liveAvatarApiUrl = 'https://api.liveavatar.com/v1/sessions/start'

    const response = await axios.post(
      liveAvatarApiUrl,
      {},
      {
        headers: {
          'Authorization': `Bearer ${session_token}`,
          'Accept': 'application/json',
        },
      }
    )

    // LiveAvatar returns { code: 100, data: { session_id, livekit_url, livekit_client_token, ... } }
    const responseData = response.data.data || response.data

    return NextResponse.json({
      session_id: responseData.session_id,
      livekit_url: responseData.livekit_url,
      livekit_client_token: responseData.livekit_client_token,
      ws_url: responseData.ws_url,
      max_session_duration: responseData.max_session_duration,
    })
  } catch (error: any) {
    console.error('LiveAvatar Start Session API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to start session'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

