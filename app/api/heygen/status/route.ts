import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const taskId = searchParams.get('task_id')

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      )
    }

    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'HeyGen API key is not configured' },
        { status: 500 }
      )
    }

    // HeyGen API endpoint for checking task status
    const heygenApiUrl = `https://api.heygen.com/v1/video_status.get?task_id=${taskId}`

    const response = await axios.get(heygenApiUrl, {
      headers: {
        'X-Api-Key': process.env.HEYGEN_API_KEY,
        'Content-Type': 'application/json',
      },
    })

    return NextResponse.json({
      status: response.data.data.status,
      video_url: response.data.data.video_url,
      error: response.data.data.error,
    })
  } catch (error: any) {
    console.error('HeyGen Status API error:', error.response?.data || error.message)
    return NextResponse.json(
      { 
        error: error.response?.data?.error?.message || error.message || 'Failed to check video status' 
      },
      { status: error.response?.status || 500 }
    )
  }
}


