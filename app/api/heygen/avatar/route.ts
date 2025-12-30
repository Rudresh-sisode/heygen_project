import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Get avatar details by ID - useful for verification
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const avatarId = searchParams.get('avatar_id') || process.env.HEYGEN_AVATAR_ID

    if (!avatarId) {
      return NextResponse.json(
        { error: 'Avatar ID is required' },
        { status: 400 }
      )
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // LiveAvatar API endpoint for getting avatar by ID
    // Reference: https://docs.liveavatar.com/reference/get_avatar_by_id_v1_avatars__avatar_id__get
    const liveAvatarApiUrl = `https://api.liveavatar.com/v1/avatars/${avatarId}`

    // Try X-API-KEY first (for session token creation), then Bearer token
    let response
    try {
      response = await axios.get(liveAvatarApiUrl, {
        headers: {
          'X-API-KEY': process.env.HEYGEN_API_KEY,
          'Accept': 'application/json',
        },
      })
    } catch (error: any) {
      // If X-API-KEY fails, try Bearer token
      if (error.response?.status === 401 || error.response?.status === 403) {
        response = await axios.get(liveAvatarApiUrl, {
          headers: {
            'Authorization': `Bearer ${process.env.HEYGEN_API_KEY}`,
            'Accept': 'application/json',
          },
        })
      } else {
        throw error
      }
    }

    return NextResponse.json({
      avatar: response.data,
    })
  } catch (error: any) {
    console.error('LiveAvatar Get Avatar API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to get avatar details'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

