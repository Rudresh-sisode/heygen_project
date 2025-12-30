# Architecture Overview

## System Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                           │
│                    (Next.js Frontend - React)                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────┐
        │      VoiceInput Component           │
        │  (MediaRecorder - Audio Recording)  │
        └─────────────────────────────────────┘
                              │
                              │ User speaks (audio recorded)
                              ▼
        ┌─────────────────────────────────────┐
        │    POST /api/transcribe             │
        │  (OpenAI Whisper API)               │
        │  - Converts audio to text           │
        └─────────────────────────────────────┘
                              │
                              │ Transcript text
                              ▼
        ┌─────────────────────────────────────┐
        │      page.tsx (Main Component)      │
        │  - Manages conversation state       │
        │  - Orchestrates voice/chat/avatar   │
        └─────────────────────────────────────┘
                              │
                              │ Transcript
                              ▼
        ┌─────────────────────────────────────┐
        │    POST /api/chat                   │
        │  (OpenAI GPT-4o-mini API)          │
        │  - Processes with conversation      │
        │    history for context              │
        │  - Returns AI response text         │
        └─────────────────────────────────────┘
                              │
                              │ AI Response Text
                              ▼
        ┌─────────────────────────────────────┐
        │    HeyGenAvatar Component           │
        │  - Receives response text           │
        │  - Manages LiveKit connection       │
        │  - Handles WebRTC streaming         │
        └─────────────────────────────────────┘
                              │
                              │ Text to speak
                              ▼
        ┌─────────────────────────────────────┐
        │    POST /api/heygen                 │
        │  (LiveAvatar Session Management)   │
        │  - Creates/uses session             │
        │  - Returns LiveKit credentials     │
        └─────────────────────────────────────┘
                              │
                              │ LiveKit URL + Token
                              ▼
        ┌─────────────────────────────────────┐
        │    LiveKit Client                   │
        │  (livekit-client npm package)       │
        │  - Connects to LiveKit room         │
        │  - Subscribes to video/audio tracks │
        └─────────────────────────────────────┘
                              │
                              │ WebRTC Connection
                              ▼
        ┌─────────────────────────────────────┐
        │    LiveKit Server                  │
        │  (Managed by LiveAvatar)            │
        │  - WebRTC signaling                 │
        │  - Media streaming                   │
        └─────────────────────────────────────┘
                              │
                              │ Video/Audio Stream
                              ▼
        ┌─────────────────────────────────────┐
        │    LiveAvatar Service               │
        │  - Avatar rendering                 │
        │  - Lip-sync generation              │
        │  - Text-to-speech                   │
        └─────────────────────────────────────┘
                              │
                              │ Real-time Video Stream
                              ▼
        ┌─────────────────────────────────────┐
        │    Video Element                    │
        │  (HTML5 <video> tag)                │
        │  - Displays avatar video            │
        │  - Plays audio                      │
        └─────────────────────────────────────┘
```

## Component Architecture

### Frontend Components

#### 1. **page.tsx** (Main Orchestrator)
- **Location**: `app/page.tsx`
- **Responsibilities**:
  - Manages overall application state
  - Coordinates between VoiceInput, Chat API, and HeyGenAvatar
  - Maintains conversation history
  - Handles user interactions

**State Management**:
```typescript
- messages: Message[]           // Conversation history
- isListening: boolean          // Voice input status
- isProcessing: boolean          // AI processing status
- isAvatarSpeaking: boolean     // Avatar speaking status
- avatarResponseText: string    // Text to send to avatar
```

**Flow**:
1. User speaks → `VoiceInput` captures audio
2. Transcript received → `handleTranscript()` called
3. User message added to conversation history
4. POST to `/api/chat` with conversation history
5. AI response received → Added to conversation history
6. Response text sent to `HeyGenAvatar` component

---

#### 2. **VoiceInput Component**
- **Location**: `components/VoiceInput.tsx`
- **Technology**: MediaRecorder API + OpenAI Whisper
- **Responsibilities**:
  - Records user audio from microphone
  - Sends audio to OpenAI Whisper API for transcription
  - Provides start/stop recording controls

**Features**:
- Uses `MediaRecorder` API for audio recording
- Records in WebM format (best browser support)
- Sends audio to `/api/transcribe` endpoint
- Shows recording and transcribing states
- Error handling for microphone access issues

---

#### 3. **HeyGenAvatar Component**
- **Location**: `components/HeyGenAvatar.tsx`
- **Technology**: LiveKit Client SDK
- **Responsibilities**:
  - Manages LiveKit WebRTC connection
  - Sends text to avatar via data channel
  - Displays video stream
  - Handles connection lifecycle

**Key Features**:
- **Connection Management**:
  - Creates/reuses LiveKit room connection
  - Maintains persistent connection across messages
  - Handles reconnection on disconnect

- **Video Track Management**:
  - Subscribes to video tracks from avatar
  - Attaches tracks to HTML5 video element
  - Handles track reattachment on reconnection

- **Text Sending**:
  - Sends text via WebRTC data channel
  - Uses LiveAvatar event format: `{ event_type: "avatar.speak_text", text: "..." }`
  - Publishes to `agent-control` topic (required by LiveAvatar)

**Connection Flow**:
1. Receives text prop → Checks if already connected
2. If connected → Sends text immediately
3. If not connected → Creates new connection
4. Connects to LiveKit using credentials from `/api/heygen`
5. Subscribes to video/audio tracks
6. Sends text via data channel
7. Displays video stream

---

### Backend API Routes

#### 1. **POST /api/transcribe**
- **Location**: `app/api/transcribe/route.ts`
- **Technology**: OpenAI Whisper API
- **Purpose**: Convert audio recordings to text

**Request**:
- FormData with audio file (multipart/form-data)
- Audio format: WebM (opus codec)

**Response**:
```json
{
  "text": "Transcribed text from audio"
}
```

**Features**:
- Accepts audio files in various formats
- Uses Whisper-1 model for transcription
- Language detection (defaults to English)
- Error handling for invalid audio files

---

#### 2. **POST /api/chat**
- **Location**: `app/api/chat/route.ts`
- **Technology**: OpenAI API (GPT-4o-mini)
- **Purpose**: Generate AI responses with conversation context

**Request**:
```json
{
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." }
  ]
}
```

**Response**:
```json
{
  "message": "AI generated response text"
}
```

**Features**:
- Maintains conversation history
- Filters messages for valid roles
- Configurable temperature and max tokens
- Error handling for API failures

---

#### 3. **POST /api/heygen**
- **Location**: `app/api/heygen/route.ts`
- **Technology**: LiveAvatar API
- **Purpose**: Manage LiveAvatar sessions and return LiveKit credentials

**Request**:
```json
{
  "text": "Text for avatar to speak",
  "session_token": "optional-existing-token"
}
```

**Response**:
```json
{
  "success": true,
  "session_id": "...",
  "livekit_url": "wss://...",
  "livekit_client_token": "...",
  "ws_url": "..."
}
```

**Session Management Flow**:
1. **Context Creation** (if needed):
   - Creates LiveAvatar context with persona
   - Stores context ID for reuse
   - Falls back to existing context if creation fails

2. **Session Token Creation**:
   - Creates session token with FULL mode
   - Links avatar, voice, and context
   - Returns session_token

3. **Session Start**:
   - Starts LiveAvatar session
   - Returns LiveKit connection credentials
   - Provides WebRTC streaming URL and token

**Features**:
- Automatic context creation
- Session token reuse
- Error handling for credits/API issues
- Support for existing contexts

---

## Data Flow

### 1. User Speech → Text
```
User speaks
  ↓
VoiceInput (MediaRecorder - records audio)
  ↓
Audio blob (WebM format)
  ↓
POST /api/transcribe (OpenAI Whisper)
  ↓
Transcript text
  ↓
page.tsx (handleTranscript)
```

### 2. Text → AI Response
```
Transcript
  ↓
POST /api/chat
  ↓
OpenAI GPT-4o-mini
  ↓
AI Response Text
  ↓
page.tsx (setAvatarResponseText)
```

### 3. AI Response → Avatar Video
```
Response Text
  ↓
HeyGenAvatar component
  ↓
POST /api/heygen (if new session)
  ↓
LiveAvatar API
  ↓
LiveKit credentials
  ↓
LiveKit Client connection
  ↓
WebRTC data channel (send text)
  ↓
LiveAvatar processes text
  ↓
Video stream via WebRTC
  ↓
HTML5 video element
```

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (React 18)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Voice Input**: MediaRecorder API (Browser native) + OpenAI Whisper
- **WebRTC**: LiveKit Client SDK (`livekit-client`)

### Backend
- **Runtime**: Node.js (Next.js API Routes)
- **AI Service**: OpenAI API (GPT-4o-mini)
- **Avatar Service**: LiveAvatar API
- **HTTP Client**: Axios

### External Services
- **OpenAI**: 
  - Whisper API for speech-to-text transcription
  - GPT-4o-mini for AI conversation generation
- **LiveAvatar**: Avatar rendering and streaming
- **LiveKit**: WebRTC infrastructure (managed by LiveAvatar)

## Key Design Decisions

### 1. **Session Persistence**
- LiveKit connection is maintained across messages
- Session token is reused to avoid creating new sessions
- Video tracks are reattached if connection drops

### 2. **Conversation Context**
- Frontend maintains conversation history
- Each API call includes full history for context
- System message sets AI personality

### 3. **Error Handling**
- Graceful degradation if voice input fails
- Retry logic for connection issues
- User-friendly error messages
- Console logging for debugging

### 4. **LiveAvatar Integration**
- Uses FULL mode with context for automatic conversation
- Sends text via WebRTC data channel (not API)
- Follows LiveAvatar event format requirements
- Publishes to `agent-control` topic

## Environment Variables

```env
# Required
OPENAI_API_KEY=sk-...              # OpenAI API key
HEYGEN_API_KEY=...                 # LiveAvatar API key
HEYGEN_AVATAR_ID=...                # Avatar ID

# Optional
HEYGEN_VOICE_ID=...                 # Voice ID (has default)
HEYGEN_CONTEXT_ID=...               # Context ID (auto-created if not set)
```

## File Structure

```
heygen_project/
├── app/
│   ├── api/
│   │   ├── transcribe/
│   │   │   └── route.ts          # OpenAI Whisper transcription API
│   │   ├── chat/
│   │   │   └── route.ts          # OpenAI chat API
│   │   └── heygen/
│   │       ├── route.ts          # LiveAvatar session management
│   │       ├── session/
│   │       │   └── route.ts      # Session token creation
│   │       ├── start/
│   │       │   └── route.ts      # Session start
│   │       ├── speak/
│   │       │   └── route.ts      # Send text to session (placeholder)
│   │       └── context/
│   │           └── route.ts      # Context management
│   ├── page.tsx                  # Main application page
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Global styles
├── components/
│   ├── VoiceInput.tsx            # Speech-to-text component
│   └── HeyGenAvatar.tsx         # Avatar display and WebRTC
├── types/
│   └── index.ts                  # TypeScript interfaces
└── package.json                  # Dependencies
```

## Communication Protocols

### 1. **WebRTC Data Channel**
- **Topic**: `agent-control` (for command events)
- **Format**: JSON
- **Event Type**: `avatar.speak_text`
- **Payload**: `{ "event_type": "avatar.speak_text", "text": "..." }`

### 2. **HTTP API**
- **RESTful endpoints** for session management
- **JSON request/response** format
- **Error handling** with status codes

## Performance Considerations

1. **Connection Reuse**: Maintains single LiveKit connection
2. **Track Management**: Efficiently subscribes/unsubscribes tracks
3. **State Management**: Minimal re-renders with React hooks
4. **Error Recovery**: Automatic reconnection on failures

## Security

1. **API Keys**: Stored in environment variables (`.env.local`)
2. **No Client Exposure**: API keys never sent to frontend
3. **HTTPS Required**: WebRTC requires secure context
4. **Session Tokens**: Temporary, session-specific credentials

## Future Enhancements

1. **Audio Input**: Direct audio streaming to LiveAvatar
2. **Session Persistence**: Store sessions in database
3. **Multi-user Support**: Multiple concurrent sessions
4. **Custom Avatars**: Support for user-uploaded avatars
5. **Analytics**: Track usage and performance metrics

