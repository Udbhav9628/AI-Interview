"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Phone, MessageSquare } from "lucide-react"
import { formatTime } from "@/lib/utils"
import InterviewerAvatar from "../public/InterviewerAvatar.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface VoiceWidgetProps {
  status: "connecting" | "connected" | "ended"
  isMuted: boolean
  elapsedTime: number
  onToggleMute: () => void
  onEndCall: () => void
  onToggleTranscription: () => void
}

export default function VoiceWidget({
  status,
  isMuted,
  elapsedTime,
  onToggleMute,
  onEndCall,
  onToggleTranscription,
}: VoiceWidgetProps) {
  return (
    <Card className="w-64 bg-gray-800/90 backdrop-blur-md border-gray-700 shadow-xl rounded-xl overflow-hidden transition-all duration-300 hover:scale-105">
      <CardContent className="p-4">
        <div className="flex items-center space-x-3">
          <Avatar className="w-12 h-12 border-2 border-gray-700">
            <AvatarImage
              src={InterviewerAvatar.src}
              alt="Interviewer"
              style={{ objectFit: "cover", objectPosition: "center" }}
              className="w-full h-full"
            />
            <AvatarFallback className="bg-gray-700 text-sm">TI</AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">Tech Interviewer</div>
            <div
              className={`text-xs ${status === "connected" ? "text-green-400" : status === "connecting" ? "text-yellow-400" : "text-red-400"
                }`}
            >
              {status === "connected"
                ? `Connected · ${formatTime(elapsedTime)}`
                : status === "connecting"
                  ? "Connecting..."
                  : "Call Ended"}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3">
          <Button
            variant="outline"
            size="icon"
            className={`w-8 h-8 rounded-full ${isMuted ? "bg-red-500/20 text-red-400 border-red-500/50" : "bg-gray-700/50 border-gray-600"}`}
            onClick={onToggleMute}
            disabled={status === "ended"}
          >
            {isMuted ? <MicOff size={14} /> : <Mic size={14} />}
          </Button>

          <Button
            variant="destructive"
            size="icon"
            className="w-8 h-8 rounded-full bg-red-600 hover:bg-red-700"
            onClick={onEndCall}
            disabled={status === "ended"}
          >
            <Phone size={14} className="rotate-135" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="w-8 h-8 rounded-full bg-gray-700/50 border-gray-600"
            onClick={onToggleTranscription}
            disabled={status === "ended"}
          >
            <MessageSquare size={14} />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
