import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Create a session token for LiveAvatar
export async function POST(request: NextRequest) {
  try {
    const { avatar_id, voice_id, context_id } = await request.json()

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'HeyGen/LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // LiveAvatar API endpoint for creating session token
    const liveAvatarApiUrl = 'https://api.liveavatar.com/v1/sessions/token'

    const requestBody = {
      mode: 'FULL',
      avatar_id: avatar_id || process.env.HEYGEN_AVATAR_ID,
      avatar_persona: {
        voice_id: voice_id || process.env.HEYGEN_VOICE_ID || '1bd001e7e50f421d891986aad5158bc8',
        context_id: context_id,
        language: 'en',
      },
    }

    const response = await axios.post(liveAvatarApiUrl, requestBody, {
      headers: {
        'X-API-KEY': process.env.HEYGEN_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })

    // LiveAvatar returns { code: 100, data: { session_id, session_token } }
    const responseData = response.data.data || response.data

    return NextResponse.json({
      session_id: responseData.session_id,
      session_token: responseData.session_token,
    })
  } catch (error: any) {
    console.error('LiveAvatar Session Token API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to create session token'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

