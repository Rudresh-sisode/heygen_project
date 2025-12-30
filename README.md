# HeyGen AI Voice Agent

A Next.js application that creates an AI voice agent with HeyGen avatar integration. Users can speak to the assistant, and the avatar will respond with lip-synced video.

## Features

- 🎤 **Voice Input**: Speech-to-text conversion using Web Speech API
- 🤖 **AI Chat**: OpenAI-powered conversation with context history
- 🎬 **HeyGen Avatar**: Lip-synced avatar video responses
- 💬 **Conversation History**: Maintains context for better responses

## Prerequisites

- Node.js 18+ and npm/yarn
- OpenAI API key
- **LiveAvatar API key** (HeyGen now uses LiveAvatar API - get it from https://app.liveavatar.com/developers)
- LiveAvatar Avatar ID

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env.local` file in the root directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   HEYGEN_API_KEY=your_liveavatar_api_key_here
   HEYGEN_AVATAR_ID=your_avatar_id_here
   ```
   
   **Important:** HeyGen now uses LiveAvatar API. Get your API key from:
   - https://app.liveavatar.com/developers
   - Note: Old HeyGen API keys won't work - you need a LiveAvatar API key

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## How It Works

1. **User speaks** → Voice input is converted to text using Web Speech API
2. **Text is sent to AI** → OpenAI processes the message with conversation history
3. **AI responds** → Response text is generated with context
4. **Avatar speaks** → LiveAvatar API generates lip-synced video/stream from the response text
5. **Video plays** → Avatar appears to be speaking the response

**Note:** LiveAvatar uses session-based WebRTC streaming. The current implementation includes API routes for session management. For full streaming support, you may need to integrate LiveKit client.

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── chat/          # AI chat API route
│   │   └── heygen/        # HeyGen avatar API route
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Main page component
├── components/
│   ├── VoiceInput.tsx     # Speech-to-text component
│   └── HeyGenAvatar.tsx   # Avatar video component
├── types/
│   └── index.ts           # TypeScript types
└── package.json
```

## API Routes

### `/api/chat`
- **Method**: POST
- **Body**: `{ messages: Message[] }`
- **Returns**: `{ message: string }`

### `/api/heygen`
- **Method**: POST
- **Body**: `{ text: string }`
- **Returns**: `{ video_url: string, task_id: string }`

## Browser Compatibility

- Chrome/Edge: Full support
- Safari: Full support
- Firefox: Limited speech recognition support

## Notes

- The HeyGen API may return a `task_id` instead of a direct video URL. You may need to implement polling to check video generation status.
- Conversation history is maintained in the frontend state. For production, consider storing it in a database.
- The Web Speech API requires HTTPS in production (works on localhost for development).

## License

MIT


