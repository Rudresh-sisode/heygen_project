# LiveAvatar API Setup Guide

## Important: HeyGen Now Uses LiveAvatar API

HeyGen has transitioned to **LiveAvatar API** which uses a **session-based WebRTC streaming approach** instead of simple REST API video generation.

## API Endpoints

Based on the [LiveAvatar documentation](https://docs.liveavatar.com/reference/create_session_token_v1_sessions_token_post), the correct API base URL is:

- **Base URL**: `https://api.liveavatar.com/v1`
- **Authentication**: `X-API-KEY` header with your API key

## Implementation Options

### Option 1: LiveAvatar Streaming (Real-time, Recommended)

LiveAvatar uses WebRTC for real-time streaming. This requires:
1. Creating a session token
2. Starting a session
3. Connecting to LiveKit room
4. Streaming video/audio

**Pros:**
- Real-time interaction
- Lower latency
- Better for conversational AI

**Cons:**
- More complex setup
- Requires LiveKit integration
- WebRTC connection management

### Option 2: Check for Video Generation Endpoint

HeyGen might still have a video generation endpoint. Check:
- Your HeyGen dashboard
- API documentation at https://docs.liveavatar.com
- Contact HeyGen support

## Current Implementation

I've created API routes for LiveAvatar:

1. **`/api/heygen/session`** - Create session token
2. **`/api/heygen/start`** - Start a session
3. **`/api/heygen`** - Send text to avatar (requires session)

## Setup Steps

1. **Get LiveAvatar API Key:**
   - Visit: https://app.liveavatar.com/developers
   - Note: HeyGen API keys are NOT compatible with LiveAvatar
   - You need a separate LiveAvatar API key

2. **Update Environment Variables:**
   ```env
   HEYGEN_API_KEY=your_liveavatar_api_key_here
   HEYGEN_AVATAR_ID=your_avatar_id_here
   ```

3. **For Full Streaming Implementation:**
   - Install LiveKit client: `npm install livekit-client`
   - Update the avatar component to use WebRTC streaming
   - See: https://docs.liveavatar.com/docs/quick-start-guide

## Testing the API

Test the session creation endpoint:

```bash
curl -X POST https://api.liveavatar.com/v1/sessions/token \
  -H "X-API-KEY: your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "FULL",
    "avatar_id": "your_avatar_id",
    "avatar_persona": {
      "voice_id": "your_voice_id",
      "language": "en"
    }
  }'
```

## Next Steps

1. **Verify your API key works** with the session token endpoint
2. **Check LiveAvatar documentation** for the correct endpoints
3. **Consider using LiveKit** for full streaming implementation
4. **Or find** if there's a simpler video generation endpoint

## Resources

- [LiveAvatar API Documentation](https://docs.liveavatar.com)
- [Quick Start Guide](https://docs.liveavatar.com/docs/quick-start-guide)
- [API Key Configuration](https://docs.liveavatar.com/docs/api-key-configuration)

