'use client'

import { useState, useEffect, useRef } from 'react'

interface VoiceInputProps {
  onTranscript: (text: string) => void
  isListening: boolean
  onListeningChange: (isListening: boolean) => void
}

const VoiceInput = ({ onTranscript, isListening, onListeningChange }: VoiceInputProps) => {
  const [isSupported, setIsSupported] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  useEffect(() => {
    // Check if MediaRecorder is supported
    if (typeof window !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      setIsSupported(true)
    } else {
      setIsSupported(false)
    }
  }, [])

  const startRecording = async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      
      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus', // Use WebM format (best browser support)
      })

      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop())

        // Create audio blob
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        
        // Transcribe using OpenAI
        await transcribeAudio(audioBlob)
        
        setIsRecording(false)
        onListeningChange(false)
      }

      mediaRecorderRef.current = mediaRecorder
      mediaRecorder.start()
      setIsRecording(true)
      onListeningChange(true)
    } catch (error: any) {
      console.error('Error starting recording:', error)
      alert(`Error accessing microphone: ${error.message}`)
      setIsRecording(false)
      onListeningChange(false)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
    }
  }

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true)
    
    try {
      // Create FormData to send audio file
      const formData = new FormData()
      formData.append('audio', audioBlob, 'recording.webm')

      // Send to OpenAI transcription API
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to transcribe audio')
      }

      // Send transcript to parent component
      if (data.text && data.text.trim()) {
        onTranscript(data.text.trim())
      }
    } catch (error: any) {
      console.error('Error transcribing audio:', error)
      alert(`Error transcribing audio: ${error.message || 'Failed to transcribe'}`)
    } finally {
      setIsTranscribing(false)
    }
  }

  const handleStartListening = () => {
    if (!isRecording && !isTranscribing) {
      startRecording()
    }
  }

  const handleStopListening = () => {
    if (isRecording) {
      stopRecording()
    }
  }

  // Update isListening based on recording state
  useEffect(() => {
    onListeningChange(isRecording || isTranscribing)
  }, [isRecording, isTranscribing, onListeningChange])

  if (!isSupported) {
    return (
      <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
        <p>Audio recording is not supported in your browser. Please use a modern browser with microphone access.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        onClick={isRecording ? handleStopListening : handleStartListening}
        disabled={isTranscribing}
        className={`px-8 py-4 rounded-full font-semibold text-white transition-all duration-300 ${
          isRecording
            ? 'bg-red-500 hover:bg-red-600 animate-pulse'
            : isTranscribing
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-500 hover:bg-blue-600'
        }`}
        aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        tabIndex={0}
      >
        {isTranscribing ? (
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 bg-white rounded-full animate-pulse"></span>
            Transcribing...
          </span>
        ) : isRecording ? (
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 bg-white rounded-full animate-pulse"></span>
            Recording...
          </span>
        ) : (
          '🎤 Start Speaking'
        )}
      </button>
      {isRecording && (
        <p className="text-sm text-gray-600 dark:text-gray-400">Speak now... Click again to stop and transcribe.</p>
      )}
      {isTranscribing && (
        <p className="text-sm text-gray-600 dark:text-gray-400">Processing your speech...</p>
      )}
    </div>
  )
}

export default VoiceInput
