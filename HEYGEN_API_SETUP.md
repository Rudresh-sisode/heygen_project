# HeyGen API Setup Guide

## Current Issue: 404 Error

The HeyGen API is returning a 404 error, which means the endpoint URL might be incorrect. Here's how to fix it:

## Finding the Correct API Endpoint

1. **Check HeyGen's Official Documentation:**
   - Visit: https://docs.heygen.com
   - Look for "REST API" or "Video Generation API" documentation
   - Find the correct endpoint for generating talking avatar videos

2. **Common Endpoint Formats to Try:**
   - `https://api.heygen.com/v1/video.generate`
   - `https://api.heygen.com/v1/video/generate`
   - `https://api.heygen.com/v2/video.generate`
   - `https://api.heygen.com/v1/talking_photo.generate`

3. **Update the Endpoint:**
   - Edit `/app/api/heygen/route.ts`
   - Update line 31 with the correct endpoint from HeyGen's documentation

## Alternative: Use HeyGen Streaming Avatar SDK

If you prefer real-time streaming instead of pre-generated videos, consider using HeyGen's Streaming Avatar SDK:

### Installation:
```bash
npm install @heygen/streaming-avatar livekit-client
```

### Benefits:
- Real-time avatar interaction
- Lower latency
- Better for conversational AI

### Documentation:
- https://docs.heygen.com/docs/streaming-avatar-sdk
- Example: https://github.com/HeyGen-Official/InteractiveAvatarNextJSDemo

## Current Implementation (REST API)

The current implementation uses the REST API approach which:
- Generates videos asynchronously
- Returns video URLs when ready
- Good for pre-generated content

## Next Steps

1. **Verify API Credentials:**
   - Ensure `HEYGEN_API_KEY` is correct in `.env.local`
   - Ensure `HEYGEN_AVATAR_ID` is correct

2. **Check API Documentation:**
   - Log into your HeyGen dashboard
   - Check the API documentation section
   - Verify the correct endpoint format

3. **Test the Endpoint:**
   - Use Postman or curl to test the endpoint directly
   - Verify the request body format matches HeyGen's requirements

4. **Update the Code:**
   - Once you have the correct endpoint, update it in `/app/api/heygen/route.ts`

## Error Debugging

The improved error handling will now show:
- HTTP status code
- Error message from HeyGen
- The URL that was called
- More detailed error information

Check your server logs for detailed error information when testing.


