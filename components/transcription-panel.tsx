"use client"

import type React from "react"

import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Code, Send } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

interface Message {
  id: string
  sender: "interviewer" | "interviewee"
  content: string
  timestamp: Date
  isCode?: boolean
}

interface TranscriptionPanelProps {
  messages: Message[]
  onOpenCodeModal: () => void
  onAddMessage: (content: string) => void
}

export default function TranscriptionPanel({ messages, onOpenCodeModal, onAddMessage }: TranscriptionPanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputRef.current && inputRef.current.value.trim()) {
      onAddMessage(inputRef.current.value)
      inputRef.current.value = ""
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
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="bg-gray-800 border-gray-700 hover:bg-gray-700"
            onClick={onOpenCodeModal}
          >
            <Code size={20} />
          </Button>

          <Input
            ref={inputRef}
            placeholder="Type your response..."
            className="flex-1 bg-gray-800 border-gray-700 focus-visible:ring-gray-500"
          />

          <Button type="submit" size="icon" className="bg-gray-700 hover:bg-gray-600">
            <Send size={20} />
          </Button>
        </form>
      </div>
    </div>
  )
}
