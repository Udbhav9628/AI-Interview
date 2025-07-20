"use client"

import { useRef, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Code, Mic, Send } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import MarkdownComponent from "@/components/ui/mark-down-component";
import InterviewerAvatar from "../public/InterviewerAvatar.png";

const CodeSnippet = ({ open }: { open: any }) => {
  return (<button onClick={open} className="min-w-[120px] max-w-[220px] bg-gray-900 border border-yellow-500 rounded-lg p-3 mr-2 flex flex-col">
    <div className="flex justify-start align-start items-center gap-2 mb-1 mt-1">
      <Code size={18} className="text-yellow-400" />
      <span className="text-xs text-yellow-300 font-semibold">Code Attached</span>
    </div>
  </button>)
}

interface Message {
  id: string
  sender: "interviewer" | "interviewee"
  content: string
  timestamp: Date
}

interface TranscriptionPanelProps {
  messages: Message[]
  onOpenCodeModal: (code: string) => void
  onAddMessage: (
    content: string,
    isInterviewer: boolean,
    id: number | false
  ) => void,
  appendPrompt: Function,
  statusMsg: string | null,
  callStatus: string,
  recordingStatus: string,
  setRecordingStatus: Function,
  codeAttached: string | false
}

export default function TranscriptionPanel({
  messages,
  onOpenCodeModal,
  onAddMessage,
  appendPrompt,
  statusMsg,
  callStatus,
  recordingStatus,
  setRecordingStatus,
  codeAttached
}: TranscriptionPanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const [audioPlaying, setAudioPlaying] = useState<string | null>(null)
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({})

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
        setRecordingStatus("ready")
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingStatus("recording")
      setRecordingTime(0)
    } catch (error) {
      console.error("Error accessing microphone:", error)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop())
      setIsRecording(false)
    }
  }

  const sendRecording = async () => {
    try {
      if (audioBlob) {
        setRecordingStatus("sending")

        const formData = new FormData();
        formData.append('audio', audioBlob);

        setRecordingStatus("transcribing")

        const res = await fetch('/api/transcribe', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        const code = `
\`\`\`javascript
${codeAttached}
\`\`\``
        if (codeAttached) {
          onAddMessage(data.text + code, false, false);
        } else {
          onAddMessage(data.text, false, false)
        }
        setAudioBlob(null)
        setRecordingTime(0)
        setRecordingStatus("idle")
        // TODO: Add code snippet support later
        await appendPrompt({
          role: "user",
          content: data.text
        })
      }
    } catch (error) {
      setRecordingStatus("idle")
      alert("SomeThing Went wrong send response again")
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

  const getButtonText = () => {
    switch (recordingStatus) {
      case "idle":
        return "Tap to Record"
      case "recording":
        return "Tap to Stop"
      case "ready":
        return "Tap to Send"
      case "sending":
        return "Sending..."
      case "transcribing":
        return "Transcribing..."
      default:
        return "Tap to Record"
    }
  }

  const handleRecordButtonClick = () => {
    if (recordingStatus === "idle") {
      startRecording()
    } else if (recordingStatus === "recording") {
      stopRecording()
    } else if (recordingStatus === "ready") {
      sendRecording()
    }
  }

  const getButtonColor = () => {
    switch (recordingStatus) {
      case "recording":
        return "bg-red-600 hover:bg-red-700"
      case "ready":
        return "bg-green-600 hover:bg-green-700"
      case "sending":
      case "transcribing":
        return "bg-blue-600 hover:bg-blue-700"
      default:
        return "bg-purple-600 hover:bg-purple-700"
    }
  }


  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  // Timer for recording duration
  useEffect(() => {
    if (isRecording) {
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
  }, [isRecording])

  return (
    <div className="w-full h-full flex flex-col pt-4 pb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Action bar at the top */}
      <div className="bg-gray-900 p-3 rounded-lg mb-4 flex justify-between items-center">
        <div className="text-lg font-semibold">Tech Interview</div>
        <Button
          type="button"
          variant="outline"
          onClick={onOpenCodeModal}
          className="bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-100"
        >
          <Code size={18} className="mr-2" />
          Add Code
        </Button>
      </div>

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
                    className={`w-10 h-10 mt-1 ${message.sender === "interviewer" ? "bg-gray-800" : "bg-gray-700"}`}
                  >
                    <AvatarImage
                      src={
                        message.sender === "interviewer"
                          ? InterviewerAvatar.src
                          : "/placeholder.svg?height=40&width=40"
                      }
                      alt={message.sender}
                    />
                    <AvatarFallback
                      className={
                        message.sender === "interviewer" ? "bg-gray-800 text-gray-300" : "bg-gray-700 text-gray-300"
                      }
                    >
                      {message.sender === "interviewer" ? "TI" : "ME"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-300">
                        {message.sender === "interviewer" ? "Emily" : "You"}
                      </span>
                      <span className="text-xs text-gray-500">
                        {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    <div className="text-gray-200 leading-relaxed p-3 bg-gray-800 rounded-lg border border-gray-700">
                      <MarkdownComponent blockMatch={message.content} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Recording control area */}
      <div className="mt-6">
        <div className="flex flex-col items-center gap-4">
          {/* Recording status indicator */}
          <div className="w-full flex flex-row items-start">
            {recordingStatus === "ready" && codeAttached && <CodeSnippet open={onOpenCodeModal} />}
            {recordingStatus !== "idle" && (
              <div className="flex-1 bg-gray-800 border border-gray-700 rounded-lg p-4 mb-2 relative">
                {/* Cross button in the top left */}
                {recordingStatus === "ready" && <button
                  type="button"
                  className="absolute top-4 right-3 text-gray-400 hover:text-gray-200 focus:outline-none"
                  onClick={() => setRecordingStatus("idle")}
                  aria-label="Close"
                >
                  <svg width="20" height="20" fill="none" viewBox="0 0 20 20">
                    <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M5 5l10 10M15 5l-10 10" />
                  </svg>
                </button>}
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-300">
                    {recordingStatus === "recording" && "Listening..."}
                    {recordingStatus === "ready" && "Ready to send"}
                    {recordingStatus === "sending" && "Sending..."}
                    {recordingStatus === "transcribing" && "Transcribing..."}
                  </div>
                  {recordingStatus === "recording" && <div className="text-gray-400">{formatTime(recordingTime)}</div>}
                </div>

                {/* Waveform visualization */}
                {recordingStatus === "recording" && (
                  <div className="mt-3">
                    <div className="waveform">
                      {Array.from({ length: 40 }).map((_, i) => (
                        <div
                          key={i}
                          className="waveform-bar bg-red-500"
                          style={{
                            animationDelay: `${i * 0.03}s`,
                            height: `${Math.random() * 100}%`,
                          }}
                        ></div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Progress indicator for sending/transcribing */}
                {(recordingStatus === "sending" || recordingStatus === "transcribing") && (
                  <div className="mt-3 w-full bg-gray-700 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 progress-bar"></div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Main recording button */}
          <div className="flex flex-row w-full gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onOpenCodeModal}
              className="bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-100 flex-shrink-0"
              aria-label="Add Code"
            >
              <Code size={22} className="mr-1" />
              Code
            </Button>
            <Button
              onClick={handleRecordButtonClick}
              disabled={callStatus !== "connected" || recordingStatus === "sending" || recordingStatus === "transcribing"}
              className={cn(
                "w-full py-4 text-lg font-medium rounded-full transition-all duration-300",
                getButtonColor(),
                recordingStatus === "recording" && "animate-pulse",
              )}
            >
              {recordingStatus === "recording" ? (
                <Mic size={24} className="mr-2 animate-pulse" />
              ) : recordingStatus === "ready" ? (
                <Send size={24} className="mr-2" />
              ) : (
                <Mic size={24} className="mr-2" />
              )}
              {getButtonText()}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
