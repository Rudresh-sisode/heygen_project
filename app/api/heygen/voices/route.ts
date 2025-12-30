import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

// List available voices
export async function GET(request: NextRequest) {
  try {
    if (!process.env.HEYGEN_API_KEY) {
      return NextResponse.json(
        { error: 'LiveAvatar API key is not configured' },
        { status: 500 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const voiceId = searchParams.get('voice_id')

    // If voice_id is provided, get specific voice details
    if (voiceId) {
      const voiceUrl = `https://api.liveavatar.com/v1/voices/${voiceId}`
      
      try {
        const response = await axios.get(voiceUrl, {
          headers: {
            'X-API-KEY': process.env.HEYGEN_API_KEY,
            'Accept': 'application/json',
          },
        })

        // LiveAvatar returns { code: 100, data: { id, name, description, ... } }
        const voiceData = response.data.data || response.data

        return NextResponse.json({
          voice: voiceData,
        })
      } catch (error: any) {
        return NextResponse.json(
          {
            error: 'Voice not found',
            details: error.response?.data?.message || error.message,
          },
          { status: error.response?.status || 404 }
        )
      }
    }

    // Otherwise, list all voices
    const voicesUrl = 'https://api.liveavatar.com/v1/voices'

    const response = await axios.get(voicesUrl, {
      headers: {
        'X-API-KEY': process.env.HEYGEN_API_KEY,
        'Accept': 'application/json',
      },
    })

    // LiveAvatar returns { code: 100, data: { results: [...], count, ... } }
    const responseData = response.data.data || response.data
    const voices = responseData.results || responseData || []

    return NextResponse.json({
      voices: voices,
      count: responseData.count || voices.length,
      note: 'Use a voice ID from this list in your HEYGEN_VOICE_ID environment variable or when creating sessions.',
    })
  } catch (error: any) {
    console.error('LiveAvatar Voices API error:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
    })

    const errorMessage = error.response?.data?.error?.message || 
                        error.response?.data?.message ||
                        error.message ||
                        'Failed to list voices'

    return NextResponse.json(
      { error: errorMessage },
      { status: error.response?.status || 500 }
    )
  }
}

