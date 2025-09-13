"use client"

import { useRef, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Code, Mic, X } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import MarkdownComponent from "@/components/ui/mark-down-component"
import InterviewerAvatar from "../public/InterviewerAvatar.png"
import { useSession } from "next-auth/react"

const ChatLoadingState = () => (
  <div className="flex justify-start animate-in fade-in slide-in-from-left-4 duration-500">
    <div className="flex flex-row max-w-[80%] gap-3">
      <Avatar className="w-10 h-10 mt-1 bg-gray-800 animate-pulse">
        <AvatarImage src={InterviewerAvatar.src} alt="interviewer" />
        <AvatarFallback className="bg-gray-800 text-gray-300">TI</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-gray-300">Emily</span>
          <span className="text-xs text-gray-500">
            {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <div className="text-gray-200 leading-relaxed p-4 bg-gray-800 rounded-lg border border-gray-700 relative overflow-hidden chat-loading-glow mt-1.5">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/10 to-transparent animate-pulse"></div>
          <div className="relative z-10">
            <div className="flex items-center space-x-3">
              <div className="flex space-x-1">
                {[0, 200, 400].map((delay) => (
                  <div
                    key={delay}
                    className="w-2 h-2 bg-blue-400 rounded-full chat-loading-dots"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
              <span className="text-sm text-gray-400 font-medium">Emily is thinking...</span>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 chat-loading-shimmer"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
)

interface Message {
  id: string
  sender: "interviewer" | "interviewee"
  content: string
  timestamp: Date
}

interface TranscriptionPanelProps {
  messages: Message[]
  onOpenCodeModal: (code: string) => void
  onAddMessage: (content: string, isInterviewer: boolean, id: number | false) => void
  appendPrompt: Function
  callStatus: string
  recordingStatus: string
  setRecordingStatus: Function
  codeAttached: string | false
  isThinking?: boolean
}

export default function TranscriptionPanel({
  messages,
  onOpenCodeModal,
  onAddMessage,
  appendPrompt,
  callStatus,
  recordingStatus,
  setRecordingStatus,
  codeAttached,
  isThinking = false,
}: TranscriptionPanelProps) {
  const { data } = useSession()

  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const startRecording = async () => {
    if (recordingStatus === "idle") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mediaRecorder = new MediaRecorder(stream)
        mediaRecorderRef.current = mediaRecorder
        audioChunksRef.current = []

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data)
        }

        mediaRecorder.start()
        setIsRecording(true)
        setRecordingStatus("recording")
        setRecordingTime(0)
      } catch (e) {
        console.error(e)
      }
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/wav" })
        setIsRecording(false)
        setRecordingStatus("ended")
        await sendRecording(blob)
      }
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop())
      setIsRecording(false)
    }
  }

  const sendRecording = async (blob: Blob) => {
    try {
      setRecordingStatus("transcribing")

      const fd = new FormData()
      fd.append("audio", blob)

      const res = await fetch("/api/transcribe", { method: "POST", body: fd })
      const { text } = await res.json()
      const full = codeAttached ? text + `\n\`\`\`js\n${codeAttached}\n\`\`\`` : text
      onAddMessage(full, false, false)

      setRecordingTime(0)
      setRecordingStatus("idle")
      await appendPrompt({ role: "user", content: text })
    } catch {
      setRecordingStatus("idle")
      alert("Error during transcription.")
    }
  }

  const formatTimeLocal = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`
  }

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      try { mediaRecorderRef.current.stop(); mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop()) } catch { }
    }
    audioChunksRef.current = []
    setRecordingTime(0)
    setIsRecording(false)
    setRecordingStatus("idle")
  }

  const getButtonLabel = () => {
    switch (recordingStatus) {
      case "idle": return "Start Answering"
      case "recording": return `${formatTimeLocal(recordingTime)} • Submit`
      case "transcribing": return "Processing Your Answer..."
      case "ended": return "Session Ended"
      default: return "Start Answering"
    }
  }

  const handleRecordButtonClick = () => {
    if (recordingStatus === "idle") startRecording()
    else if (recordingStatus === "recording") stopRecording()
  }

  const getButtonColor = () => {
    if (recordingStatus === "recording") return "bg-red-600 hover:bg-red-700"
    if (recordingStatus === "transcribing") return "bg-blue-600 hover:bg-blue-700"
    return "bg-purple-600 hover:bg-purple-700"
  }

  useEffect(() => {
    if (scrollAreaRef.current) {
      const el = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (el) el.scrollTop = el.scrollHeight
    }
  }, [messages, isThinking])

  useEffect(() => {
    if (isRecording) timerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1e3)
    else if (timerRef.current) clearInterval(timerRef.current)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isRecording])

  return (
    <div className="w-full h-full flex flex-col pt-4 pb-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full pr-4 hide-scrollbar" ref={scrollAreaRef}>
          <div className="space-y-6 pb-4">
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === 'interviewer' ? 'justify-start' : 'justify-end'}`}>
                <div className={`flex ${msg.sender === 'interviewer' ? 'flex-row' : 'flex-row-reverse'} max-w-[80%] gap-3`}>
                  <Avatar className={`w-10 h-10 mt-1 ${msg.sender === 'interviewer' ? 'bg-gray-800' : 'bg-gray-700'}`}>
                    <AvatarImage src={msg.sender === 'interviewer' ? InterviewerAvatar.src : data?.user?.image} alt={msg.sender} />
                    <AvatarFallback className={msg.sender === 'interviewer' ? 'bg-gray-800 text-gray-300' : 'bg-gray-700 text-gray-300'}>
                      {msg.sender === 'interviewer' ? 'TI' : 'ME'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-300">
                        {msg.sender === 'interviewer' ? 'Emily' : 'You'}
                      </span>
                      <span className="text-xs text-gray-500">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-gray-200 leading-relaxed p-3 bg-gray-800 rounded-lg border border-gray-700">
                      <MarkdownComponent blockMatch={msg.content} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {isThinking && <ChatLoadingState />}
          </div>
        </ScrollArea>
      </div>

      <div className="flex flex-col items-center gap-4 w-full px-4 mt-6">
        <div className="flex flex-row w-full gap-3 flex-wrap">
          {/* Button 1 */}
          <Button
            type="button"
            variant="outline"
            onClick={onOpenCodeModal}
            className="bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-100"
            aria-label="Add Code"
            disabled={recordingStatus === 'ended'}
          >
            <Code size={22} className="mr-1" /> Code
          </Button>

          {/* Button 2 & 3 container */}
          <div className="flex flex-1 gap-2 min-w-0">
            {/* Button 2 (Record) */}
            <Button
              onClick={handleRecordButtonClick}
              disabled={
                callStatus !== 'connected' ||
                recordingStatus === 'transcribing' ||
                recordingStatus === 'ended'
              }
              className={cn(
                "flex-1 min-w-0 px-4 py-4 text-sm sm:text-base font-medium rounded-full transition-all duration-300 truncate",
                getButtonColor(),
                recordingStatus === 'recording' && "animate-pulse"
              )}
            >
              {['idle'].includes(recordingStatus) && (
                <Mic size={20} className="mr-2 animate-pulse" />
              )}
              {getButtonLabel()}
            </Button>

            {/* Button 3 (Cancel) */}
            {recordingStatus === 'recording' && (
              <Button
                variant="outline"
                onClick={cancelRecording}
                className="bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-100 flex-shrink-0 px-3"
                aria-label="Cancel recording"
              >
                Cancel <X size={18} className="ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>


    </div>
  )
}
