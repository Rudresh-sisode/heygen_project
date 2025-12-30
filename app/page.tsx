'use client'

import { useState, useCallback, useRef } from 'react'
import VoiceInput from '@/components/VoiceInput'
import HeyGenAvatar, { type HeyGenAvatarRef } from '@/components/HeyGenAvatar'
import type { Message } from '@/types'

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'system',
      content: 'You are a helpful AI assistant. Keep your responses concise and natural for voice conversation.',
    },
  ])
  const [isListening, setIsListening] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false)
  const [currentTranscript, setCurrentTranscript] = useState('')
  const [avatarResponseText, setAvatarResponseText] = useState<string | null>(null)
  const avatarRef = useRef<HeyGenAvatarRef>(null)

  const handleTranscript = useCallback(async (transcript: string) => {
    if (!transcript.trim()) return

    setCurrentTranscript(transcript)
    setIsProcessing(true)

    // Add user message to conversation history
    const userMessage: Message = {
      role: 'user',
      content: transcript,
      timestamp: new Date(),
    }

    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)

    try {
      // Get AI response with conversation history
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: updatedMessages.map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get AI response')
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message,
        timestamp: new Date(),
      }

      // Add assistant message to conversation history
      setMessages((prev) => [...prev, assistantMessage])

      // Send response text to HeyGen avatar
      setAvatarResponseText(data.message)
      setIsAvatarSpeaking(true)
    } catch (error: any) {
      console.error('Error processing transcript:', error)
      alert(`Error: ${error.message || 'Failed to process your request'}`)
    } finally {
      setIsProcessing(false)
      setCurrentTranscript('')
    }
  }, [messages])

  const handleVideoReady = useCallback(() => {
    setIsAvatarSpeaking(false)
  }, [])

  const handleDisconnect = useCallback(() => {
    if (avatarRef.current) {
      avatarRef.current.disconnect()
    }
    // Clear conversation state
    setAvatarResponseText(null)
    setIsAvatarSpeaking(false)
  }, [])

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-2">
            HeyGen AI Voice Agent
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Speak naturally and watch the avatar respond
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Avatar Display */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Avatar Response
              </h2>
              {avatarResponseText && (
                <button
                  onClick={handleDisconnect}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                  title="End Call"
                >
                  <span>📞</span>
                  <span>End Call</span>
                </button>
              )}
            </div>
            <HeyGenAvatar 
              ref={avatarRef}
              text={avatarResponseText} 
              onVideoReady={handleVideoReady} 
            />
          </div>

          {/* Conversation History */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Conversation History
            </h2>
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {messages
                .filter((msg) => msg.role !== 'system')
                .map((msg, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      msg.role === 'user'
                        ? 'bg-blue-100 dark:bg-blue-900/30 ml-4'
                        : 'bg-green-100 dark:bg-green-900/30 mr-4'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-semibold text-sm">
                        {msg.role === 'user' ? '👤 You' : '🤖 Assistant'}:
                      </span>
                      <p className="text-gray-800 dark:text-gray-200 flex-1">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Voice Input Section */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8">
          <h2 className="text-xl font-semibold mb-6 text-center text-gray-900 dark:text-white">
            Voice Input
          </h2>
          <VoiceInput
            onTranscript={handleTranscript}
            isListening={isListening}
            onListeningChange={setIsListening}
          />

          {/* Status Indicators */}
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            {isListening && (
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                <span className="text-sm text-gray-700 dark:text-gray-300">Listening...</span>
              </div>
            )}
            {isProcessing && (
              <div className="flex items-center gap-2 px-4 py-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
                <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                <span className="text-sm text-gray-700 dark:text-gray-300">Processing...</span>
              </div>
            )}
            {isAvatarSpeaking && (
              <div className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 rounded-full">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span className="text-sm text-gray-700 dark:text-gray-300">Avatar Speaking...</span>
              </div>
            )}
          </div>

          {currentTranscript && (
            <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Your input:</p>
              <p className="text-gray-900 dark:text-white">{currentTranscript}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}


