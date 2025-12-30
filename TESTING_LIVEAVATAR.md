# Testing LiveAvatar API

## API Endpoints Created

Based on the [LiveAvatar API documentation](https://docs.liveavatar.com), I've created the following endpoints:

### 1. Get Avatar Details
**Endpoint:** `GET /api/heygen/avatar?avatar_id=YOUR_AVATAR_ID`

This verifies your avatar ID and API key are correct.

**Test:**
```bash
curl http://localhost:3000/api/heygen/avatar?avatar_id=YOUR_AVATAR_ID
```

### 2. Create Session Token
**Endpoint:** `POST /api/heygen/session`

**Request Body:**
```json
{
  "avatar_id": "your_avatar_id",
  "voice_id": "your_voice_id",
  "context_id": "your_context_id" // optional
}
```

**Test:**
```bash
curl -X POST http://localhost:3000/api/heygen/session \
  -H "Content-Type: application/json" \
  -d '{
    "avatar_id": "your_avatar_id",
    "voice_id": "your_voice_id"
  }'
```

### 3. Start Session
**Endpoint:** `POST /api/heygen/start`

**Request Body:**
```json
{
  "session_token": "token_from_step_2"
}
```

**Test:**
```bash
curl -X POST http://localhost:3000/api/heygen/start \
  -H "Content-Type: application/json" \
  -d '{
    "session_token": "your_session_token"
  }'
```

## Important Notes

### Authentication
LiveAvatar API uses different authentication methods:
- **Session Token Creation:** Uses `X-API-KEY` header
- **Other Endpoints:** May use `Authorization: Bearer` header

### LiveAvatar vs Video Generation

**Important:** LiveAvatar is designed for **real-time WebRTC streaming**, not static video generation. 

For your use case (text → video), you have two options:

#### Option A: Use LiveAvatar Streaming (Real-time)
- Requires LiveKit client integration
- Real-time video/audio streaming
- Better for interactive conversations
- More complex setup

#### Option B: Find Video Generation Endpoint
- Check if LiveAvatar/HeyGen still has a video generation API
- Look for endpoints like:
  - `/v1/video/generate`
  - `/v1/video/create`
  - `/v1/talking_photo/generate`

## Next Steps

1. **Test Avatar Endpoint First:**
   ```bash
   # Verify your API key and avatar ID work
   curl http://localhost:3000/api/heygen/avatar?avatar_id=YOUR_AVATAR_ID
   ```

2. **If Avatar Endpoint Works:**
   - Your API key is valid
   - Your avatar ID is correct
   - Proceed to test session creation

3. **If You Get 404/401 Errors:**
   - Verify your API key at: https://app.liveavatar.com/developers
   - Ensure you're using a LiveAvatar API key (not old HeyGen key)
   - Check the avatar ID in your LiveAvatar dashboard

4. **For Video Generation:**
   - Check LiveAvatar documentation for video generation endpoints
   - Or consider using the streaming approach with LiveKit

## Resources

- [LiveAvatar API Reference](https://docs.liveavatar.com/reference)
- [Get Avatar By ID](https://docs.liveavatar.com/reference/get_avatar_by_id_v1_avatars__avatar_id__get)
- [Create Session Token](https://docs.liveavatar.com/reference/create_session_token_v1_sessions_token_post)
- [Quick Start Guide](https://docs.liveavatar.com/docs/quick-start-guide)

