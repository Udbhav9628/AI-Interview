"use client"

import { useState, useEffect } from "react"
import VoiceCallInterface from "@/components/voice-call-interface"
import TranscriptionPanel from "@/components/transcription-panel"
import VoiceWidget from "@/components/voice-widget"
import CodeInputModal from "@/components/code-input-modal"

export default function Home() {
    const [callStatus, setCallStatus] = useState<"connecting" | "connected" | "ended">("connecting")
    const [isMuted, setIsMuted] = useState(false)
    const [elapsedTime, setElapsedTime] = useState(0)
    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
    const [showTranscription, setShowTranscription] = useState(false)

    const [text, setText] = useState("");
    const [audioUrl, setAudioUrl] = useState("");
    const [loading, setLoading] = useState(false);

    const [messages, setMessages] = useState<
        Array<{
            id: string
            sender: "interviewer" | "interviewee"
            content: string
            timestamp: Date
            isCode?: boolean
        }>
    >([
        {
            id: "1",
            sender: "interviewer",
            content:
                "Hello! Thanks for joining the interview today. Could you introduce yourself and tell me about your experience with React?",
            timestamp: new Date(),
        },
    ])

    const handleEndCall = () => {
        setCallStatus("ended")
    }

    const handleToggleMute = () => {
        setIsMuted((prev) => !prev)
    }

    const handleToggleTranscription = () => {
        setShowTranscription((prev) => !prev)
    }

    const handleAddMessage = (content: string, isCode = false) => {
        setMessages((prev) => [
            ...prev,
            {
                id: Date.now().toString(),
                sender: "interviewee",
                content,
                timestamp: new Date(),
                isCode,
            },
        ])
    }

    const handleAddCodeSnippet = (code: string) => {
        handleAddMessage(code, true)
        setIsCodeModalOpen(false)
    }

    const startInterview = async () => {
        setLoading(true);
        try {
            const prompt = [
                {
                    role: "system",
                    content: "You are a technical interviewer assessing a candidate.",
                },
                {
                    role: "user",
                    content: "Ask me a React.js interview question.",
                },
            ];

            const res = await fetch("/api/interview", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt }),
            });

            if (!res.ok) throw new Error("API Error");

            const data = await res.json();
            setText(data.text);
            setAudioUrl(data.audioUrl);

        } catch (error) {
            console.error("Interview error:", error);
            alert("Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    // Simulate connecting to call
    useEffect(() => {
        const timer = setTimeout(() => {
            setCallStatus("connected")
        }, 2000)

        return () => clearTimeout(timer)
    }, [])

    // Call timer
    useEffect(() => {
        let interval: NodeJS.Timeout

        if (callStatus === "connected") {
            interval = setInterval(() => {
                setElapsedTime((prev) => prev + 1)
            }, 1000)
        }

        return () => {
            if (interval) clearInterval(interval)
        }
    }, [callStatus])

    return (
        <main className="min-h-screen bg-gradient-to-br from-gray-950 to-gray-950 text-gray-100">
            <div className="container mx-auto p-4 h-screen relative">
                <div
                    className={`transition-all duration-500 ease-in-out ${showTranscription ? "scale-90 opacity-0 pointer-events-none absolute" : "scale-100 opacity-100"}`}
                >
                    <VoiceCallInterface
                        status={callStatus}
                        isMuted={isMuted}
                        elapsedTime={elapsedTime}
                        onToggleMute={handleToggleMute}
                        onEndCall={handleEndCall}
                        onToggleTranscription={handleToggleTranscription}
                    />
                </div>

                {showTranscription && (
                    <div className="flex h-full">
                        <TranscriptionPanel
                            messages={messages}
                            onOpenCodeModal={() => setIsCodeModalOpen(true)}
                            onAddMessage={handleAddMessage}
                        />
                        <div className="absolute top-4 right-4 z-10">
                            <VoiceWidget
                                status={callStatus}
                                isMuted={isMuted}
                                elapsedTime={elapsedTime}
                                onToggleMute={handleToggleMute}
                                onEndCall={handleEndCall}
                                onToggleTranscription={handleToggleTranscription}
                            />
                        </div>
                    </div>
                )}

                <CodeInputModal
                    isOpen={isCodeModalOpen}
                    onClose={() => setIsCodeModalOpen(false)}
                    onSubmit={handleAddCodeSnippet}
                />
            </div>
        </main>
    )
}