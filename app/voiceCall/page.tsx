"use client"

import { useState, useEffect, useRef } from "react"

// Declare SpeechRecognition type globally
declare global {
    interface Window {
        webkitSpeechRecognition: any;
    }
    type SpeechRecognition = typeof window.webkitSpeechRecognition;
}
import VoiceCallInterface from "@/components/voice-call-interface"
import TranscriptionPanel from "@/components/transcription-panel"
import VoiceWidget from "@/components/voice-widget"
import CodeInputModal from "@/components/code-input-modal"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { openingPrompt } from "@/lib/prompts"

export default function Home() {
    const router = useRouter()
    const { data: session, status } = useSession()

    const [callStatus, setCallStatus] = useState<"connecting" | "connected" | "ended">("connecting")

    const hasStarted = useRef(false);

    const [isMuted, setIsMuted] = useState(false)
    const [elapsedTime, setElapsedTime] = useState(0)
    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
    const [showTranscription, setShowTranscription] = useState(false)

    const [audioUrl, setAudioUrl] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [aiTextResponse, setAiTextResponse] = useState("");
    const [userTextResponse, setUserTextResponse] = useState("")
    const [recognitionInstance, setRecognitionInstance] = useState<SpeechRecognition | null>(null);

    // const [userData, setUserData] = useState(null)

    //Chat Messages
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

    const callOpenAIEdge = async (prompt: any[]) => {
        try {
            const res = await fetch("/api/openai-edge", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt }),
            })
            if (!res.ok) throw new Error("API Error")
            const data = await res.json()
            setAiTextResponse(data.text)
            setAudioUrl(data.audioUrl)
        } catch (error) {
            alert("Something went wrong.")
        }
    }

    const startInterview = async () => {
        if (session?.user?.id) {
            try {
                const res = await fetch(`/api/save-user?googleId=${session?.user?.id}`);
                const data = await res.json();
                // setUserData(data)
                await callOpenAIEdge(openingPrompt(data.technology))
                setCallStatus("connected");
            } catch (_) {
                alert("Failed to fetch user data. Redirecting to home page.");
                router.replace("/");
            }
        }
    }

    const startListening = () => {
        setUserTextResponse("");
        if (isListening) {
            if (recognitionInstance) {
                recognitionInstance.stop();
                setRecognitionInstance(null);
            }
            setIsListening(false);
            return;
        } else {
            setIsListening(true);
        }

        if (!("webkitSpeechRecognition" in window)) {
            alert("Your browser does not support Speech Recognition., Kindly use Chrome");
            return;
        }

        const recognition = new window.webkitSpeechRecognition();
        recognition.lang = "en-US";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event: any) => {
            let finalTranscript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript + " ";
                }
            }
            setUserTextResponse((prevText) => prevText + finalTranscript);
            console.log("Result:", finalTranscript);
        };

        recognition.onerror = (event: any) => {
            alert(`Speech recognition error: ${event.error}`)
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
        setRecognitionInstance(recognition);
    };

    useEffect(() => {
        if (audioUrl) {
            const audio = new Audio(audioUrl);
            audio.play();
            audio.addEventListener("ended", startListening);
            return () => {
                audio.removeEventListener("ended", startListening);
                audio.pause();
            };
        }
    }, [audioUrl]);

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

    useEffect(() => {
        if (status === "loading") return
        if (!session) {
            router.replace("/onboardingFlow")
        }
    }, [session, status, router])

    useEffect(() => {
        if (!hasStarted.current) {
            hasStarted.current = true;
            startInterview();
        }
    }, []);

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