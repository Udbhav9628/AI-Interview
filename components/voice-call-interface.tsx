"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Phone, Volume2, VolumeX, MessageSquare } from "lucide-react"
import { formatTime } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface VoiceCallInterfaceProps {
  status: "connecting" | "connected" | "ended"
  isMuted: boolean
  elapsedTime: number
  onToggleMute: () => void
  onEndCall: () => void
  onToggleTranscription: () => void
}

export default function VoiceCallInterface({
  status,
  isMuted,
  elapsedTime,
  onToggleMute,
  onEndCall,
  onToggleTranscription,
}: VoiceCallInterfaceProps) {
  const [isVolumeOn, setIsVolumeOn] = useState(true)

  return (
    <Card className="w-full max-w-2xl mx-auto mt-20 bg-gray-800/50 backdrop-blur-md border-gray-700 shadow-xl rounded-xl overflow-hidden">
      <CardContent className="p-8">
        <div className="flex flex-col items-center justify-center space-y-8">
          <div className="relative">
            <Avatar className="w-40 h-40 border-4 border-gray-700">
              <AvatarImage src="/placeholder.svg?height=160&width=160" alt="Interviewer" />
              <AvatarFallback className="bg-gray-700 text-3xl">TI</AvatarFallback>
            </Avatar>
            <div
              className={`absolute bottom-2 right-2 w-6 h-6 rounded-full ${status === "connected" ? "bg-green-500" : status === "connecting" ? "bg-yellow-500" : "bg-red-500"} border-2 border-gray-800`}
            ></div>
          </div>

          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold">Tech Interviewer</h2>
            <div
              className={`text-lg font-medium ${status === "connected" ? "text-green-400" : status === "connecting" ? "text-yellow-400" : "text-red-400"
                }`}
            >
              {status === "connected" ? "Connected" : status === "connecting" ? "Connecting..." : "Call Ended"}
            </div>

            {status !== "ended" && <div className="text-gray-400 mt-2">{formatTime(elapsedTime)}</div>}
          </div>

          <div className="flex items-center justify-center space-x-6 mt-8">
            <Button
              variant="outline"
              size="icon"
              className={`w-14 h-14 rounded-full ${isMuted ? "bg-red-500/20 text-red-400 border-red-500/50" : "bg-gray-700/50 border-gray-600"}`}
              onClick={onToggleMute}
              disabled={status === "ended"}
            >
              {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </Button>

            <Button
              variant="destructive"
              size="icon"
              className="w-14 h-14 rounded-full bg-gray-700/50 hover:bg-red-500/20"
              onClick={onEndCall}
              disabled={status === "ended"}
            >
              <Phone size={24} className="rotate-135" />
            </Button>

            {/* <Button
              variant="outline"
              size="icon"
              className="w-14 h-14 rounded-full bg-gray-700/50 border-gray-600"
              onClick={() => setIsVolumeOn(!isVolumeOn)}
              disabled={status === "ended"}
            >
              {isVolumeOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
            </Button> */}
          </div>

          <Button
            variant="outline"
            className="mt-6 bg-gray-700/50 border-gray-600 hover:bg-gray-600"
            onClick={onToggleTranscription}
            disabled={status === "ended"}
          >
            <MessageSquare className="mr-2 h-4 w-4" />
            Show Transcription
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
