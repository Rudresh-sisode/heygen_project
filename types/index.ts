export interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: Date
}

export interface ConversationState {
  messages: Message[]
  isListening: boolean
  isProcessing: boolean
  isAvatarSpeaking: boolean
  currentTranscript: string
}

export interface HeyGenResponse {
  video_url?: string
  task_id?: string
  status?: string
  error?: string
}


