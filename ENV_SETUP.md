# Environment Variables Setup Guide

## Quick Start

Create a `.env.local` file in the root directory of your project with the following variables:

## Required Variables

### 1. OPENAI_API_KEY
**Required:** Yes  
**Purpose:** Used for AI chat responses (OpenAI GPT)  
**Where to get it:**
- Visit: https://platform.openai.com/api-keys
- Create a new API key
- Copy and paste it here

**Example:**
```env
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 2. HEYGEN_API_KEY
**Required:** Yes  
**Purpose:** LiveAvatar API key for avatar integration  
**Where to get it:**
- Visit: https://app.liveavatar.com/developers
- Log in to your LiveAvatar account
- Copy your API key from the Developers section
- **Important:** You need a LiveAvatar API key (old HeyGen keys won't work)

**Example:**
```env
HEYGEN_API_KEY=your_liveavatar_api_key_here
```

### 3. HEYGEN_AVATAR_ID
**Required:** Yes  
**Purpose:** Specifies which avatar to use  
**Where to get it:**
- Visit: https://app.liveavatar.com/home
- Go to "Avatars" section
- Click on a preset or custom avatar
- Copy the avatar ID from the URL or avatar details
- **Or** use the API: `GET /api/heygen/avatars` to list all available avatars

**Example:**
```env
HEYGEN_AVATAR_ID=cf653660-3368-4934-b820-0d11cf289d59
```

## Optional Variables

### 4. HEYGEN_VOICE_ID
**Required:** No (has default)  
**Purpose:** Specifies which voice to use for the avatar  
**Default:** `1bd001e7e50f421d891986aad5158bc8`  
**Where to get it:**
- Use the API: `GET /api/heygen/voices` to list all available voices
- Choose a voice ID from the list

**Example:**
```env
HEYGEN_VOICE_ID=your_preferred_voice_id_here
```

### 5. HEYGEN_CONTEXT_ID
**Required:** No (will be created automatically)  
**Purpose:** Context for the avatar persona (system prompt, opening text)  
**Default:** Created automatically with name "AI Voice Agent Context"  
**Where to get it:**
- Create manually: `POST /api/heygen/context`
- Or list existing: `GET /api/heygen/context`
- Copy the `context_id` from the response

**Example:**
```env
HEYGEN_CONTEXT_ID=cf653660-3368-4934-b820-0d11cf289d59
```

## Complete .env.local Example

```env
# Required
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
HEYGEN_API_KEY=your_liveavatar_api_key_here
HEYGEN_AVATAR_ID=your_avatar_id_here

# Optional
# HEYGEN_VOICE_ID=your_preferred_voice_id_here
# HEYGEN_CONTEXT_ID=your_context_id_here
```

## About LiveKit

**You do NOT need LiveKit environment variables!**

LiveKit credentials are provided automatically by LiveAvatar:
- When you start a session via `/api/heygen`, LiveAvatar returns:
  - `livekit_url` - The LiveKit server URL
  - `livekit_client_token` - Temporary token for this session
- These are **dynamic** and **session-specific** - not stored in `.env`
- The LiveKit client uses these credentials to connect to the WebRTC stream
- No additional LiveKit API keys or configuration needed

## Setup Steps

1. **Copy the example file:**
   ```bash
   cp .env.example .env.local
   ```

2. **Edit `.env.local` and add your actual values:**
   - Replace `your_openai_api_key_here` with your OpenAI API key
   - Replace `your_liveavatar_api_key_here` with your LiveAvatar API key
   - Replace `your_avatar_id_here` with your avatar ID

3. **Get your Avatar ID (if you don't have it):**
   ```bash
   # After setting HEYGEN_API_KEY, you can list avatars:
   curl http://localhost:3000/api/heygen/avatars
   ```

4. **Restart your development server:**
   ```bash
   npm run dev
   ```

## Verification

After setting up your `.env.local` file, you can verify your configuration:

1. **Test OpenAI API:**
   - Try speaking - the AI should respond

2. **Test LiveAvatar API:**
   ```bash
   curl http://localhost:3000/api/heygen/avatars
   ```
   - Should return a list of avatars (not an error)

3. **Test Avatar:**
   ```bash
   curl "http://localhost:3000/api/heygen/avatar?avatar_id=YOUR_AVATAR_ID"
   ```
   - Should return avatar details

## Troubleshooting

### "Invalid API key" Error
- Verify your API key is correct (no extra spaces)
- Make sure you're using a LiveAvatar API key (not old HeyGen key)
- Restart your dev server after updating `.env.local`

### "Avatar not found" Error
- Verify your avatar ID is correct
- Make sure the avatar ID exists in your LiveAvatar account
- Try listing avatars to see available IDs

### "Context required" Error
- Context will be created automatically
- If it fails, create one manually using `/api/heygen/context`
- Or set `HEYGEN_CONTEXT_ID` to an existing context

## About LiveKit Integration

**Important:** You don't need any LiveKit-specific environment variables!

### How LiveKit Works with LiveAvatar:

1. **LiveAvatar provides LiveKit credentials:**
   - When you call `/api/heygen` with text, it creates a LiveAvatar session
   - LiveAvatar returns `livekit_url` and `livekit_client_token` in the response
   - These are temporary, session-specific credentials

2. **LiveKit client uses these credentials:**
   - The `HeyGenAvatar` component receives these credentials from the API
   - It connects to LiveKit using `livekit-client` package
   - No separate LiveKit API keys needed

3. **No configuration required:**
   - LiveKit server is managed by LiveAvatar
   - You just need `livekit-client` npm package (already added)
   - Credentials are obtained automatically from LiveAvatar API

### Summary:
- ✅ **Need:** `HEYGEN_API_KEY` (to get LiveKit credentials from LiveAvatar)
- ❌ **Don't need:** Separate LiveKit API keys or configuration
- ✅ **Already have:** `livekit-client` package installed

## Security Notes

- **Never commit `.env.local` to git** (it's already in `.gitignore`)
- Keep your API keys secure
- Don't share your `.env.local` file
- Use different keys for development and production
- LiveKit tokens are temporary and session-specific (automatically managed)

