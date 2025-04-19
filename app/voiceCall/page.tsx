
"use client"

import ChatInterface from "@/components/chat-interface"
import { ThemeProvider } from "@/components/theme-provider"
import VoiceCallInterface from "@/components/voice-call-interface"

export default function voiceCall() {
    return (
        <ThemeProvider>
            <main className="min-h-screen bg-white dark:bg-gray-950">
                <div className="container mx-auto p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[calc(100vh-50px)]">
                        <VoiceCallInterface />
                        <ChatInterface />
                    </div>
                </div>
            </main>
        </ThemeProvider>
    )
}
