"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "./ui/textarea"

type Message = {
  id: string
  content: string
  sender: "user" | "contact"
  timestamp: Date
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content: "Hi there! How are you doing today?",
      sender: "contact",
      timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
    },
    {
      id: "2",
      content: "I'm doing well, thanks for asking! How about you?",
      sender: "user",
      timestamp: new Date(Date.now() - 1000 * 60 * 4), // 4 minutes ago
    },
    {
      id: "3",
      content: "I'm great! Just wanted to discuss the project timeline.",
      sender: "contact",
      timestamp: new Date(Date.now() - 1000 * 60 * 3), // 3 minutes ago
    },
  ])

  const [newMessage, setNewMessage] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const handleSendMessage = () => {
    if (newMessage.trim() === "") return

    const message: Message = {
      id: Date.now().toString(),
      content: newMessage,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages([...messages, message])
    setNewMessage("")

    // Simulate a response after 1-3 seconds
    const responseDelay = Math.floor(Math.random() * 2000) + 1000
    setTimeout(() => {
      const responses = [
        "That sounds good!",
        "I understand, let's proceed with that.",
        "Could you provide more details?",
        "I'll check and get back to you.",
        "Let's discuss this further on our call.",
      ]

      const responseMessage: Message = {
        id: Date.now().toString(),
        content: responses[Math.floor(Math.random() * responses.length)],
        sender: "contact",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, responseMessage])
    }, responseDelay)
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  return (
    <Card className="h-full flex flex-col border-gray-200 dark:border-gray-800 shadow-md">
      <CardHeader className="pb-2">
        <CardTitle>Chat</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full px-4">
          <div className="space-y-4 pb-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${message.sender === "user"
                      ? "bg-black text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    }`}
                >
                  <p>{message.content}</p>
                  <p
                    className={`text-xs mt-1 ${message.sender === "user" ? "text-gray-300" : "text-gray-500 dark:text-gray-400"
                      }`}
                  >
                    {formatTime(message.timestamp)}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter className="pt-2">
        <div className="flex w-full space-x-2">
          <Textarea
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSendMessage()
              }
            }}
            className="border-gray-300 dark:border-gray-700"
          />
          <Button onClick={handleSendMessage} disabled={newMessage.trim() === ""} variant="default" size="icon">
            <Send size={18} />
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
