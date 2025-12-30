'use client'

import { useState, useEffect, useRef, forwardRef, useImperativeHandle, useCallback } from 'react'
import { Room, RoomEvent, RemoteParticipant, RemoteTrack, RemoteTrackPublication, Track } from 'livekit-client'

interface HeyGenAvatarProps {
  text: string | null
  onVideoReady?: (videoUrl: string) => void
}

export interface HeyGenAvatarRef {
  disconnect: () => void
}

interface LiveKitCredentials {
  livekit_url: string
  livekit_client_token: string
  session_id: string
  ws_url?: string
  embed_url?: string // Iframe embed URL if available
}

const HeyGenAvatar = forwardRef<HeyGenAvatarRef, HeyGenAvatarProps>(({ text, onVideoReady }, ref) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const roomRef = useRef<Room | null>(null)
  const credentialsRef = useRef<LiveKitCredentials | null>(null)

  // Helper function to send text to avatar
  const sendTextToAvatar = async (textToSend: string, sessionId: string, room?: Room | null) => {
    const activeRoom = room || roomRef.current
    
    // Check connection state more carefully
    if (!activeRoom) {
      console.warn('Room not available, cannot send text')
      return
    }

    // Check connection state - use room.state
    const isConnected = activeRoom.state === 'connected'
    
    if (!isConnected) {
      console.log('Room not connected yet, waiting...', { state: activeRoom.state })
      // Wait up to 3 seconds for connection
      let attempts = 0
      while (attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 100))
        if (activeRoom.state === 'connected') {
          console.log('Room connected after waiting')
          break
        }
        attempts++
      }
      
      if (activeRoom.state !== 'connected') {
        console.warn('Room still not connected after waiting', { state: activeRoom.state })
        return
      }
    }

    try {
      console.log('Sending text to avatar:', textToSend, 'Session:', sessionId)
      
      // Try multiple methods to send text
      let textSent = false
      
      // Method 1: Try API endpoint first (more reliable for subsequent messages)
      try {
        console.log('Trying API endpoint to send text...')
        const speakResponse = await fetch('/api/heygen/speak', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_id: sessionId,
            text: textToSend,
          }),
        })
        
        const speakData = await speakResponse.json()
        if (speakResponse.ok) {
          if (speakData.success !== false) {
            console.log('✅ Text sent via API successfully:', speakData.message || 'Success')
            textSent = true
          } else {
            console.log('API returned but not successful, will try data channel:', speakData)
          }
        } else {
          console.warn('API send failed:', speakData)
        }
      } catch (apiError: any) {
        console.warn('API send error:', apiError)
      }
      
      // Method 2: Also try WebRTC data channel (in case API doesn't work)
      if (!textSent) {
        try {
          console.log('Trying WebRTC data channel...')
          // LiveAvatar requires specific event_type format for FULL mode
          // According to LiveAvatar docs: { "event_type": "avatar.speak_text", "text": "..." }
          const messageFormats = [
            // Correct format for LiveAvatar FULL mode
            JSON.stringify({ event_type: 'avatar.speak_text', text: textToSend }),
            // Alternative formats to try
            JSON.stringify({ event_type: 'avatar.speak_text', text: textToSend, session_id: sessionId }),
            JSON.stringify({ type: 'avatar.speak_text', text: textToSend }),
            // Fallback formats
            JSON.stringify({ type: 'speak', text: textToSend }),
            JSON.stringify({ type: 'text', text: textToSend }),
            textToSend, // Plain text as last resort
          ]
          
          for (const messageFormat of messageFormats) {
            try {
              const textData = typeof messageFormat === 'string' && !messageFormat.startsWith('{')
                ? new TextEncoder().encode(messageFormat)
                : new TextEncoder().encode(messageFormat)
              
              // According to LiveAvatar docs: Command events must be published to topic "agent-control"
              // https://docs.liveavatar.com/docs/full-mode-events
              try {
                await activeRoom.localParticipant.publishData(textData, {
                  reliable: true,
                  topic: 'agent-control', // Required topic for command events per LiveAvatar docs
                })
                const eventType = typeof messageFormat === 'string' && !messageFormat.startsWith('{')
                  ? 'plain text'
                  : JSON.parse(messageFormat).event_type || JSON.parse(messageFormat).type || 'unknown'
                console.log('✅ Text sent via data channel to topic: agent-control, event_type:', eventType)
                textSent = true
                break
              } catch (topicError: any) {
                // Try without topic as fallback
                await activeRoom.localParticipant.publishData(textData, {
                  reliable: true,
                })
                const eventType = typeof messageFormat === 'string' && !messageFormat.startsWith('{')
                  ? 'plain text'
                  : JSON.parse(messageFormat).event_type || JSON.parse(messageFormat).type || 'unknown'
                console.log('✅ Text sent via data channel without topic (fallback), event_type:', eventType)
                textSent = true
                break
              }
            } catch (formatError: any) {
              // Try next format
              continue
            }
          }
        } catch (dataChannelError: any) {
          console.warn('Data channel send failed:', dataChannelError)
        }
      }
      
      if (!textSent) {
        console.warn('⚠️ Could not send text via any method. Avatar might use conversation context automatically.')
      }
    } catch (sendError: any) {
      console.error('Error sending text:', sendError)
    }
  }

  // Disconnect function to end the call
  const disconnect = useCallback(async () => {
    console.log('Disconnecting from LiveKit...')
    
    // Disconnect LiveKit room
    if (roomRef.current) {
      try {
        roomRef.current.disconnect()
        console.log('LiveKit room disconnected')
      } catch (err) {
        console.error('Error disconnecting room:', err)
      }
      roomRef.current = null
    }
    
    // Stop LiveAvatar session via API (optional)
    if (credentialsRef.current?.session_id) {
      try {
        await fetch('/api/heygen/stop', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_id: credentialsRef.current.session_id,
          }),
        })
        console.log('LiveAvatar session stopped')
      } catch (error) {
        console.warn('Failed to stop session via API:', error)
      }
    }
    
    // Clear credentials
    credentialsRef.current = null
    setIsConnected(false)
    setError(null)
    setIsLoading(false)
    
    // Clear video element
    if (videoRef.current) {
      videoRef.current.srcObject = null
      videoRef.current.pause()
    }
    
    console.log('Disconnection complete')
  }, [])

  // Expose disconnect via ref
  useImperativeHandle(ref, () => ({
    disconnect,
  }), [disconnect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (roomRef.current) {
        roomRef.current.disconnect()
        roomRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!text) {
      // Don't disconnect - keep connection alive for subsequent messages
      return
    }

    const connectToLiveKit = async () => {
      // If already connected, just send the new text
      if (roomRef.current && roomRef.current.state === 'connected' && credentialsRef.current) {
        console.log('Already connected, sending new text:', text)
        setIsLoading(false)
        setIsConnected(true)
        
        // Ensure video tracks are attached (in case they got detached)
        roomRef.current.remoteParticipants.forEach((participant) => {
          participant.trackPublications.forEach((publication) => {
            if (publication.kind === Track.Kind.Video && publication.track && videoRef.current) {
              // Check if video element has a track attached
              if (!videoRef.current.srcObject || 
                  (videoRef.current.srcObject as MediaStream).getVideoTracks().length === 0) {
                console.log('Re-attaching video track for existing participant')
                try {
                  publication.track.attach(videoRef.current)
                  videoRef.current.play().catch(console.error)
                } catch (err: any) {
                  console.error('Error re-attaching track:', err)
                }
              }
            }
          })
        })
        
        // Add a small delay to ensure previous audio/video has finished
        setTimeout(async () => {
          await sendTextToAvatar(text, credentialsRef.current!.session_id, roomRef.current)
        }, 300)
        return
      }

      // If room exists but not connected, try to reconnect
      if (roomRef.current && roomRef.current.state !== 'connected' && credentialsRef.current) {
        console.log('Room exists but disconnected, reconnecting...', { state: roomRef.current.state })
        try {
          await roomRef.current.connect(
            credentialsRef.current.livekit_url,
            credentialsRef.current.livekit_client_token
          )
          console.log('Reconnected successfully')
          setIsConnected(true)
          setIsLoading(false)
          
          // Wait for tracks to be available after reconnection
          setTimeout(async () => {
            // Re-attach video tracks
            if (roomRef.current && videoRef.current) {
              roomRef.current.remoteParticipants.forEach((participant) => {
                participant.trackPublications.forEach((publication) => {
                  if (publication.kind === Track.Kind.Video && publication.track) {
                    try {
                      publication.track.attach(videoRef.current!)
                      videoRef.current!.play().catch(console.error)
                    } catch (err: any) {
                      console.error('Error attaching track after reconnect:', err)
                    }
                  }
                })
              })
            }
            
            // Send text after reconnection
            await sendTextToAvatar(text, credentialsRef.current!.session_id, roomRef.current)
          }, 500)
          return
        } catch (reconnectError: any) {
          console.warn('Reconnection failed, creating new connection:', reconnectError)
          // Clear the room ref so we create a fresh connection
          roomRef.current = null
          credentialsRef.current = null
          // Fall through to create new connection
        }
      }

      setIsLoading(true)
      setError(null)

      try {
        // Get LiveKit credentials from API
        let credentials = credentialsRef.current

        if (!credentials) {
          const response = await fetch('/api/heygen', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
          })

          const data = await response.json()

          if (!response.ok) {
            throw new Error(data.error || 'Failed to get LiveKit credentials')
          }

          if (!data.livekit_url || !data.livekit_client_token) {
            throw new Error('LiveKit credentials not provided')
          }

          credentials = {
            livekit_url: data.livekit_url,
            livekit_client_token: data.livekit_client_token,
            session_id: data.session_id,
            ws_url: data.ws_url,
          }

          credentialsRef.current = credentials
        }

        // Create LiveKit room (only if it doesn't exist)
        let room = roomRef.current
        if (!room) {
          room = new Room({
            adaptiveStream: true,
            dynacast: true,
          })
          roomRef.current = room
        } else {
          console.log('Reusing existing room connection')
          // Room already exists, just ensure it's connected
          if (room.state === 'connected') {
            await sendTextToAvatar(text, credentials.session_id, room)
            setIsLoading(false)
            return
          }
        }

        // Set up event handlers
        room.on(RoomEvent.Connected, () => {
          console.log('Connected to LiveKit room')
          setIsConnected(true)
          setIsLoading(false)
        })

        room.on(RoomEvent.Disconnected, () => {
          console.log('Disconnected from LiveKit room')
          setIsConnected(false)
          roomRef.current = null
        })

        // Helper to attach video track with retry logic
        const attachVideoTrack = (track: RemoteTrack, retries = 5) => {
          const attempt = () => {
            if (videoRef.current) {
              try {
                // Detach any existing track first to avoid conflicts
                if (videoRef.current.srcObject) {
                  const existingStream = videoRef.current.srcObject as MediaStream
                  existingStream.getTracks().forEach(t => {
                    // Only stop tracks that aren't the new one
                    if (t.id !== track.mediaStreamTrack?.id) {
                      t.stop()
                    }
                  })
                }
                
                track.attach(videoRef.current)
                console.log('Video track attached successfully')
                
                // Play video - handle potential interruption gracefully
                const playPromise = videoRef.current.play()
                if (playPromise !== undefined) {
                  playPromise.catch((err: any) => {
                    // AbortError is usually fine - just means a new track is loading
                    if (err.name !== 'AbortError') {
                      console.warn('Video play error (non-critical):', err.name)
                    }
                  })
                }
              } catch (attachError: any) {
                console.error('Error attaching video track:', attachError)
              }
            } else if (retries > 0) {
              console.log(`Video ref not available, retrying... (${retries} attempts left)`)
              setTimeout(attempt, 100)
            } else {
              console.error('Video ref is null after all retries')
            }
          }
          attempt()
        }

        room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, publication: RemoteTrackPublication, participant: RemoteParticipant) => {
          console.log('Track subscribed:', track.kind, publication.trackName || 'unnamed', 'from', participant.identity)

          if (track.kind === Track.Kind.Video) {
            console.log('Video track subscribed, attaching to video element')
            attachVideoTrack(track)
          } else if (track.kind === Track.Kind.Audio) {
            console.log('Audio track subscribed')
            // Handle audio track if needed
            const audioElement = new Audio()
            track.attach(audioElement)
            audioElement.play().catch(console.error)
          }
        })

        room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
          track.detach()
        })

        room.on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
          console.log('Participant connected:', participant.identity, participant.sid)
          
          // Subscribe to all tracks from remote participants (avatar)
          participant.trackPublications.forEach((publication) => {
            if (publication.kind === Track.Kind.Video) {
              if (publication.track) {
                console.log('Video track already available:', publication.trackName)
                attachVideoTrack(publication.track)
              } else if (publication.isSubscribed === false) {
                console.log('Subscribing to video track:', publication.trackName)
                publication.setSubscribed(true)
              }
            }
          })
          
          // Also listen for new tracks from this participant
          participant.on('trackPublished', (publication: RemoteTrackPublication) => {
            if (publication.kind === Track.Kind.Video && publication.isSubscribed === false) {
              console.log('New video track published, subscribing:', publication.trackName)
              publication.setSubscribed(true)
            }
          })
        })

        room.on(RoomEvent.TrackPublished, async (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
          console.log('Track published:', publication.kind, publication.trackName, 'by', participant.identity)
          
          // Automatically subscribe to video tracks
          if (publication.kind === Track.Kind.Video && publication.isSubscribed === false) {
            console.log('Auto-subscribing to video track')
            await publication.setSubscribed(true)
          }
        })

        // Connect to LiveKit room (only if not already connected)
        if (room.state !== 'connected') {
          await room.connect(credentials.livekit_url, credentials.livekit_client_token)
        }
        
        // Helper to attach video tracks from a participant
        const attachParticipantTracks = (participant: RemoteParticipant) => {
          participant.trackPublications.forEach((publication) => {
            if (publication.kind === Track.Kind.Video) {
              if (publication.isSubscribed === false) {
                console.log('Subscribing to video track:', publication.trackName)
                publication.setSubscribed(true)
              }
              
              // If track is already available, attach it
              if (publication.track) {
                console.log('Attaching video track:', publication.trackName)
                attachVideoTrack(publication.track)
              }
            }
          })
        }
        
        // After connection, check for existing participants and subscribe to their tracks
        room.remoteParticipants.forEach((participant) => {
          console.log('Found existing participant:', participant.identity)
          attachParticipantTracks(participant)
        })

        // Send text to avatar after connection is established
        // Wait a bit to ensure connection is fully ready and tracks are subscribed
        setTimeout(async () => {
          if (room.state === 'connected' && text) {
            console.log('Sending initial text to avatar:', text)
            await sendTextToAvatar(text, credentials.session_id, room)
          }
        }, 500)
      } catch (err: any) {
        console.error('Error connecting to LiveKit:', err)
        setError(err.message || 'Failed to connect to LiveKit')
        setIsLoading(false)
        setIsConnected(false)
        
        if (roomRef.current) {
          roomRef.current.disconnect()
          roomRef.current = null
        }
      }
    }

    connectToLiveKit()
  }, [text])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full min-h-[400px] bg-gray-100 dark:bg-gray-800 rounded-lg">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500"></div>
        <p className="mt-4 text-gray-600 dark:text-gray-400">Connecting to avatar...</p>
      </div>
    )
  }

  if (error) {
    const isCreditsError = error.includes('No credits available') || error.includes('credits')
    
    return (
      <div className={`flex flex-col items-center justify-center w-full h-full min-h-[400px] rounded-lg p-4 ${
        isCreditsError 
          ? 'bg-yellow-50 dark:bg-yellow-900/20' 
          : 'bg-red-50 dark:bg-red-900/20'
      }`}>
        <p className={`text-center mb-4 ${
          isCreditsError 
            ? 'text-yellow-700 dark:text-yellow-300' 
            : 'text-red-600 dark:text-red-400'
        }`}>
          {error}
        </p>
        {isCreditsError && (
          <div className="text-center mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Your LiveAvatar account needs credits to start sessions.
            </p>
            <a
              href="https://app.liveavatar.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            >
              Add Credits
            </a>
          </div>
        )}
        <button
          onClick={() => {
            setError(null)
            credentialsRef.current = null
            if (roomRef.current) {
              roomRef.current.disconnect()
              roomRef.current = null
            }
          }}
          className={`px-4 py-2 rounded ${
            isCreditsError
              ? 'bg-yellow-500 text-white hover:bg-yellow-600'
              : 'bg-red-500 text-white hover:bg-red-600'
          }`}
        >
          {isCreditsError ? 'OK' : 'Retry'}
        </button>
      </div>
    )
  }

  // If we have an embed URL, use iframe (simpler)
  if (credentialsRef.current?.embed_url) {
    return (
      <div className="w-full h-full">
        <div className="relative w-full h-full min-h-[400px] bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
          <iframe
            src={credentialsRef.current.embed_url}
            allow="microphone; camera"
            className="w-full h-full border-0"
            title="LiveAvatar"
          />
          {isConnected && (
            <div className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs rounded">
              Connected
            </div>
          )}
        </div>
      </div>
    )
  }

  // Otherwise use WebRTC video stream
  return (
    <div className="w-full h-full">
      <div className="relative w-full h-full min-h-[400px] bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={false}
          className="w-full h-full object-contain"
          style={{ backgroundColor: '#000' }}
        />
        {isConnected && (
          <div className="absolute top-2 right-2 px-2 py-1 bg-green-500 text-white text-xs rounded">
            Connected
          </div>
        )}
        {!isConnected && !isLoading && (
          <div className="flex items-center justify-center w-full h-full">
            <p className="text-gray-600 dark:text-gray-400">Waiting for video stream...</p>
          </div>
        )}
        {/* Debug info - remove in production */}
        {process.env.NODE_ENV === 'development' && isConnected && (
          <div className="absolute bottom-2 left-2 px-2 py-1 bg-black bg-opacity-50 text-white text-xs rounded">
            Participants: {roomRef.current?.remoteParticipants.size || 0}
          </div>
        )}
      </div>
    </div>
  )
})

HeyGenAvatar.displayName = 'HeyGenAvatar'

export default HeyGenAvatar
