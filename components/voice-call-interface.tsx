"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Phone, PhoneOff, User } from "lucide-react"
import { useMobile } from "@/hooks/use-mobile-client"

type CallStatus = "idle" | "ringing" | "connected" | "ended"

export default function VoiceCallInterface() {
  const [callStatus, setCallStatus] = useState<CallStatus>("idle")
  const [isMuted, setIsMuted] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [contact, setContact] = useState({
    name: "Jane Smith",
    avatar: "/placeholder.svg?height=100&width=100",
  })
  const isMobile = useMobile()

  // Handle call timer when connected
  useEffect(() => {
    let interval: NodeJS.Timeout

    if (callStatus === "connected") {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      setCallDuration(0)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [callStatus])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleCall = () => {
    if (callStatus === "idle") {
      setCallStatus("ringing")
      // Simulate call being answered after 2 seconds
      setTimeout(() => {
        setCallStatus("connected")
      }, 2000)
    } else {
      setCallStatus("ended")
      setTimeout(() => {
        setCallStatus("idle")
      }, 1500)
    }
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  const getStatusColor = () => {
    switch (callStatus) {
      case "ringing":
        return "bg-yellow-500"
      case "connected":
        return "bg-green-500"
      case "ended":
        return "bg-red-500"
      default:
        return "bg-gray-400"
    }
  }

  const getStatusText = () => {
    switch (callStatus) {
      case "ringing":
        return "Calling..."
      case "connected":
        return `Connected (${formatTime(callDuration)})`
      case "ended":
        return "Call ended"
      default:
        return "Ready to call"
    }
  }

  return (
    <Card className="h-full flex flex-col border-gray-200 dark:border-gray-800 shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="flex justify-between items-center">
          <span>Voice Call</span>
          <Badge variant="outline" className={`${getStatusColor()} text-white`}>
            {getStatusText()}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        <div className="flex flex-col items-center justify-center flex-1">
          <Avatar className="h-32 w-32 mb-4">
            <AvatarImage src={contact.avatar || "/placeholder.svg"} alt={contact.name} />
            <AvatarFallback>
              <User size={64} />
            </AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-bold mb-2">{contact.name}</h2>

          {callStatus === "ringing" && (
            <div className="flex space-x-2 items-center mt-4">
              <span className="animate-pulse h-3 w-3 rounded-full bg-yellow-500"></span>
              <span className="animate-pulse h-3 w-3 rounded-full bg-yellow-500 animation-delay-200"></span>
              <span className="animate-pulse h-3 w-3 rounded-full bg-yellow-500 animation-delay-400"></span>
            </div>
          )}
        </div>

        <div className="flex justify-center space-x-4 mt-6">
          {callStatus === "connected" && (
            <Button
              variant={isMuted ? "destructive" : "outline"}
              size="icon"
              className="rounded-full h-14 w-14"
              onClick={toggleMute}
            >
              {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </Button>
          )}

          <Button
            variant={callStatus === "idle" || callStatus === "ended" ? "default" : "destructive"}
            size="icon"
            className="rounded-full h-14 w-14"
            onClick={handleCall}
          >
            {callStatus === "idle" || callStatus === "ended" ? <Phone size={24} /> : <PhoneOff size={24} />}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
