"use client"

import { useRef, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Code, Mic, MicOff, Send, Play, Pause } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  sender: "interviewer" | "interviewee"
  content: string
  timestamp: Date
  isCode?: boolean
  isAudio?: boolean
  audioDuration?: number
}

interface TranscriptionPanelProps {
  messages: Message[]
  onOpenCodeModal: () => void
  onAddMessage: (content: string, isAudio?: boolean, audioDuration?: number) => void
}

export default function TranscriptionPanel({ messages, onOpenCodeModal, onAddMessage }: TranscriptionPanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "paused" | "sending">("idle")
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const [audioPlaying, setAudioPlaying] = useState<string | null>(null)
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({})

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1)
      }, 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [isRecording, isPaused])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" })
        setAudioBlob(audioBlob)
      }

      mediaRecorder.start()
      setIsRecording(true)
      setIsPaused(false)
      setRecordingStatus("recording")
      setRecordingTime(0)
    } catch (error) {
      console.error("Error accessing microphone:", error)
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.pause()
      setIsPaused(true)
      setRecordingStatus("paused")
    }
  }

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume()
      setIsPaused(false)
      setRecordingStatus("recording")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop())
      setIsRecording(false)
      setIsPaused(false)
      setRecordingStatus("idle")
    }
  }

  const toggleRecording = () => {
    if (!isRecording) {
      startRecording()
    } else if (isPaused) {
      resumeRecording()
    } else {
      pauseRecording()
    }
  }

  const sendRecording = () => {
    if (audioBlob) {
      setRecordingStatus("sending")

      // Create a URL for the audio blob
      const audioUrl = URL.createObjectURL(audioBlob)

      // In a real app, you would upload the audio file to a server
      // For this demo, we'll just add it as a message with the local URL
      onAddMessage(audioUrl, true, recordingTime)

      // Reset recording state
      setAudioBlob(null)
      setRecordingTime(0)
      setRecordingStatus("idle")
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const toggleAudioPlayback = (id: string, audioUrl: string) => {
    if (audioPlaying === id) {
      // Pause the currently playing audio
      if (audioRefs.current[id]) {
        audioRefs.current[id].pause()
      }
      setAudioPlaying(null)
    } else {
      // Pause any currently playing audio
      if (audioPlaying && audioRefs.current[audioPlaying]) {
        audioRefs.current[audioPlaying].pause()
      }

      // Play the selected audio
      if (!audioRefs.current[id]) {
        audioRefs.current[id] = new Audio(audioUrl)
        audioRefs.current[id].addEventListener("ended", () => {
          setAudioPlaying(null)
        })
      }

      audioRefs.current[id].play()
      setAudioPlaying(id)
    }
  }

  return (
    <div className="w-full h-full flex flex-col pt-20 pb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-6 pb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === "interviewer" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`flex ${message.sender === "interviewer" ? "flex-row" : "flex-row-reverse"} max-w-[80%] gap-3`}
                >
                  <Avatar
                    className={`w-10 h-10 mt-1 ${message.sender === "interviewer" ? "bg-gray-700" : "bg-gray-600"}`}
                  >
                    <AvatarImage
                      src={
                        message.sender === "interviewer"
                          ? "/placeholder.svg?height=40&width=40"
                          : "/placeholder.svg?height=40&width=40"
                      }
                      alt={message.sender}
                    />
                    <AvatarFallback>{message.sender === "interviewer" ? "TI" : "ME"}</AvatarFallback>
                  </Avatar>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {message.sender === "interviewer" ? "Tech Interviewer" : "You"}
                      </span>
                      <span className="text-xs text-gray-400">
                        {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {message.isCode ? (
                      <Card className="bg-gray-800 border-gray-700 p-4 rounded-lg">
                        <pre className="text-sm text-gray-300 font-mono whitespace-pre-wrap overflow-x-auto">
                          <code>{message.content}</code>
                        </pre>
                      </Card>
                    ) : message.isAudio ? (
                      <Card className="bg-gray-800 border-gray-700 p-3 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full bg-gray-700 hover:bg-gray-600"
                            onClick={() => toggleAudioPlayback(message.id, message.content)}
                          >
                            {audioPlaying === message.id ? <Pause size={16} /> : <Play size={16} />}
                          </Button>

                          <div className="flex-1">
                            <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "h-full bg-gradient-to-r from-gray-500 to-gray-400 rounded-full",
                                  audioPlaying === message.id ? "animate-pulse" : "",
                                )}
                                style={{ width: audioPlaying === message.id ? "100%" : "30%" }}
                              ></div>
                            </div>
                          </div>

                          <span className="text-xs text-gray-400">
                            {message.audioDuration ? formatTime(message.audioDuration) : "00:00"}
                          </span>
                        </div>
                      </Card>
                    ) : (
                      <div className="text-gray-200 leading-relaxed">{message.content}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="mt-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="bg-gray-800 border-gray-700 hover:bg-gray-700"
            onClick={onOpenCodeModal}
          >
            <Code size={20} />
          </Button>

          <div className="flex-1 bg-gray-800 border border-gray-700 rounded-md flex items-center px-4 py-2">
            {recordingStatus === "idle" && !audioBlob ? (
              <div className="text-gray-400 text-sm">Press record to start speaking...</div>
            ) : recordingStatus === "recording" ? (
              <div className="flex items-center gap-3 w-full">
                <div className="text-red-400 text-sm font-medium">Listening...</div>
                <div className="flex-1">
                  <div className="waveform">
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div
                        key={i}
                        className="waveform-bar bg-red-400"
                        style={{
                          animationDelay: `${i * 0.05}s`,
                          height: `${Math.random() * 100}%`,
                        }}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="text-gray-300">{formatTime(recordingTime)}</div>
              </div>
            ) : recordingStatus === "paused" ? (
              <div className="flex items-center gap-3 w-full">
                <div className="text-yellow-400 text-sm font-medium">Paused</div>
                <div className="flex-1">
                  <div className="waveform">
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div
                        key={i}
                        className="waveform-bar bg-yellow-400"
                        style={{ height: `${Math.random() * 100}%` }}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="text-gray-300">{formatTime(recordingTime)}</div>
              </div>
            ) : recordingStatus === "sending" ? (
              <div className="text-blue-400 text-sm font-medium">Sending...</div>
            ) : audioBlob ? (
              <div className="flex items-center gap-3 w-full">
                <div className="text-green-400 text-sm font-medium">Ready to send</div>
                <div className="flex-1">
                  <div className="waveform">
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div
                        key={i}
                        className="waveform-bar bg-green-400"
                        style={{ height: `${Math.random() * 100}%` }}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="text-gray-300">{formatTime(recordingTime)}</div>
              </div>
            ) : null}
          </div>

          <Button
            type="button"
            onClick={toggleRecording}
            size="icon"
            className={cn(
              "transition-colors duration-200",
              isRecording && !isPaused
                ? "bg-red-600 hover:bg-red-700"
                : isPaused
                  ? "bg-yellow-600 hover:bg-yellow-700"
                  : "bg-gray-700 hover:bg-gray-600",
            )}
          >
            {isRecording && !isPaused ? <MicOff size={20} /> : <Mic size={20} />}
          </Button>

          <Button
            type="button"
            onClick={sendRecording}
            size="icon"
            className="bg-gray-700 hover:bg-gray-600"
            disabled={!audioBlob}
          >
            <Send size={20} />
          </Button>
        </div>
      </div>
    </div>
  )
}
