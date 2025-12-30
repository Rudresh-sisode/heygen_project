import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// List available avatars - helps you find avatar IDs
export async function GET(request: NextRequest) {
  try {
    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // Get public avatars
    const publicAvatarsUrl = 'https://api.liveavatar.com/v1/avatars/public'
    
    // Get user avatars
    const userAvatarsUrl = 'https://api.liveavatar.com/v1/avatars'

    let publicAvatars: any[] = []
    let userAvatars: any[] = []

    // Try to get public avatars
    try {
      const publicResponse = await axios.get(publicAvatarsUrl, {
        headers: {
          'X-API-KEY': process.env.HEYGEN_API_KEY,
          'Accept': 'application/json',
        },
      })
      publicAvatars = publicResponse.data.data || publicResponse.data || []
    } catch (error: any) {
      console.log('Could not fetch public avatars:', error.response?.status)
    }

    // Try to get user avatars
    try {
      const userResponse = await axios.get(userAvatarsUrl, {
        headers: {
          'X-API-KEY': process.env.HEYGEN_API_KEY,
          'Accept': 'application/json',
        },
      })
      userAvatars = userResponse.data.data || userResponse.data || []
    } catch (error: any) {
      console.log('Could not fetch user avatars:', error.response?.status)
    }

    return NextResponse.json({
      success: true,
      public_avatars: publicAvatars,
      user_avatars: userAvatars,
      total: publicAvatars.length + userAvatars.length,
      note: 'Use the avatar_id from any of these avatars in your HEYGEN_AVATAR_ID environment variable',
    })
  } catch (error: any) {
    console.error('LiveAvatar List Avatars API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to list avatars'

    // If it's an invalid API key error, provide helpful guidance
    if (error.response?.status === 401 || error.response?.data?.code === 4001) {
      return NextResponse.json(
        {
          error: 'Invalid API key',
          message: 'Your LiveAvatar API key is invalid or not set correctly.',
          instructions: [
            '1. Go to https://app.liveavatar.com/developers',
            '2. Copy your API key from the Developers section',
            '3. Add it to your .env.local file as HEYGEN_API_KEY',
            '4. Restart your development server',
          ],
        },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

