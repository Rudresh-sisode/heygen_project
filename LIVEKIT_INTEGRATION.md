# LiveKit Integration Guide

## Overview

This project now uses **LiveKit client** to connect to LiveAvatar's WebRTC streaming service. The avatar video is streamed in real-time via WebRTC instead of static video URLs.

## Installation

```bash
npm install livekit-client
```

**Note:** You don't need any LiveKit environment variables! LiveKit credentials are provided automatically by LiveAvatar when you start a session.

## How It Works

1. **User speaks** → Speech-to-text converts to text
2. **Text sent to AI** → OpenAI generates response
3. **Response sent to LiveAvatar** → Creates/uses session
4. **LiveKit connection** → Connects to WebRTC stream
5. **Avatar streams video** → Real-time video display

## Architecture

```
Next.js Frontend
    ↓
API Call: POST /api/heygen
    ↓
LiveAvatar API
    ↓ Returns: livekit_url + livekit_client_token
LiveKit Client (livekit-client)
    ↓ WebRTC Connection (using credentials from LiveAvatar)
LiveKit Server (managed by LiveAvatar)
    ↓
LiveAvatar Avatar Stream
```

**Key Point:** LiveKit credentials come from LiveAvatar API response, not from environment variables!

## Key Components

### 1. HeyGenAvatar Component
- Connects to LiveKit using credentials from `/api/heygen`
- Handles video stream display
- Manages WebRTC connection lifecycle

### 2. API Routes
- `/api/heygen` - Creates session and returns LiveKit credentials
- `/api/heygen/speak` - Sends text to active session (if needed)

## Sending Text to Avatar

LiveAvatar may handle text in different ways:

### Option 1: Via WebRTC Data Channel
The component tries to send text via WebRTC data channel:
```typescript
await room.localParticipant.publishData(textData, {
  reliable: true,
  topic: 'avatar-text',
})
```

### Option 2: Via API Endpoint
If data channel doesn't work, it falls back to API:
```typescript
POST /api/heygen/speak
{
  "session_id": "...",
  "text": "..."
}
```

### Option 3: Automatic (FULL Mode)
In FULL mode with context, the avatar might automatically respond based on conversation context, so explicit text sending might not be needed.

## Troubleshooting

### Video Not Showing
1. Check browser console for errors
2. Verify LiveKit credentials are valid
3. Check if WebRTC is supported in your browser
4. Ensure HTTPS (required for WebRTC in production)

### Connection Issues
1. Verify `livekit_url` and `livekit_client_token` are correct
2. Check network connectivity
3. Check browser WebRTC support

### Text Not Being Spoken
1. Check LiveAvatar documentation for correct text sending method
2. Verify session is in FULL mode with context
3. Check browser console for errors
4. Try sending text via API endpoint manually

## LiveAvatar API Documentation

For the correct method to send text to an active session, check:
- LiveAvatar API documentation
- Session management endpoints
- WebRTC data channel specifications

## Next Steps

1. **Test the connection** - Try speaking and see if video appears
2. **Check LiveAvatar docs** - Find the correct method to send text
3. **Adjust text sending** - Update the component based on LiveAvatar's requirements
4. **Handle errors** - Add better error handling for edge cases

## Resources

- [LiveKit Client Documentation](https://docs.livekit.io/client-sdk-js/)
- [LiveAvatar API Documentation](https://docs.liveavatar.com)
- [WebRTC Guide](https://webrtc.org/getting-started/overview)

