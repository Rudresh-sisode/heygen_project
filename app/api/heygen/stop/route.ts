import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// Stop a LiveAvatar session
export async function POST(request: NextRequest) {
  try {
    const { session_id, session_token } = await request.json()

    if (!session_id) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      )
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    // Stop LiveAvatar session
    try {
      const headers: any = {
        'X-API-KEY': process.env.HEYGEN_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      }

      // Add session token if provided
      if (session_token) {
        headers['Authorization'] = `Bearer ${session_token}`
      }

      const response = await axios.post(
        'https://api.liveavatar.com/v1/sessions/stop',
        {
          session_id: session_id,
        },
        {
          headers,
        }
      )

      return NextResponse.json({
        success: true,
        message: 'Session stopped successfully',
        data: response.data,
      })
    } catch (error: any) {
      console.error('Failed to stop session:', error.response?.data || error.message)
      
      // Even if API call fails, return success (connection is already closed on client)
      // The LiveKit connection is closed regardless of API response
      return NextResponse.json({
        success: true,
        message: 'Connection closed',
        note: 'LiveKit connection is closed. Session may have already ended.',
        error: error.response?.data?.message || error.message,
      })
    }
  } catch (error: any) {
    console.error('Stop session API error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to stop session' },
      { status: 500 }
    )
  }
}

