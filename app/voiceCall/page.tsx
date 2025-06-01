"use client"

import { useState, useEffect, useRef } from "react"
import VoiceCallInterface from "@/components/voice-call-interface"
import TranscriptionPanel from "@/components/transcription-panel"
import VoiceWidget from "@/components/voice-widget"
import CodeInputModal from "@/components/code-input-modal"
import { signOut, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { openingPrompt } from "@/lib/prompts"

export default function Home() {
    const router = useRouter()
    const { data: session, status } = useSession()

    const hasShownTranscription = useRef(false)
    const hasStarted = useRef(false)

    const [callStatus, setCallStatus] = useState<"connecting" | "connected" | "ended">("connecting")
    const [isMuted, setIsMuted] = useState(false)
    const [elapsedTime, setElapsedTime] = useState(0)
    const [selectedTopic, setSelectedTopic] = useState('React Native')
    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
    const [showTranscription, setShowTranscription] = useState(false)
    const [audioUrl, setAudioUrl] = useState("")
    const [prompts, setPrompts] = useState<any[]>([])
    const [messages, setMessages] = useState<
        Array<{
            id: string
            sender: "interviewer" | "interviewee"
            content: string
            timestamp: Date
            isCode?: boolean
            isAudio?: boolean
            audioDuration?: number
        }>
    >([])

    useEffect(() => {
        console.log("Prompt =", prompts)
    }, [prompts])


    const scrollAreaRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (scrollAreaRef.current) {
            const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
            if (scrollElement) {
                scrollElement.scrollTop = scrollElement.scrollHeight
            }
        }
    }, [messages])

    const handleEndCall = async () => {
        setCallStatus("ended")
        router.push("/")
        // const question_answers = [];

        // const data = {
        //     qna: [{ question, answer }],
        //     metadata: [{ userId: session?.user?.id, topic: selectedTopic }]
        // };
        // try {
        //     await upsert(data);
        // } catch (error) {
        //     console.log("Upsert Error");
        // }
    }
    const handleToggleMute = () => setIsMuted((prev) => !prev)
    const handleToggleTranscription = () => setShowTranscription((prev) => !prev)

    const handleAddMessage = (content: string, isAudio = false, audioDuration?: number, isInterviewer = false) => {
        setMessages((prev) => [
            ...prev,
            {
                id: Date.now().toString(),
                sender: isInterviewer ? "interviewer" : "interviewee",
                content,
                timestamp: new Date(),
                isAudio,
                audioDuration,
            },
        ])
    }

    const handleAddCodeSnippet = (code: string) => {
        handleAddMessage(code, false)
        setIsCodeModalOpen(false)
    }

    const chat = async (prompt: Array<any>) => {
        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt }),
            })
            if (!res.ok) throw new Error("API Error")
            const data = await res.json()
            handleAddMessage(data.text, false, 0, true)
            setAudioUrl(data.audioUrl)
        } catch (err) {
            console.log("err ==", err)
            alert("Something went wrong.")
        }
    }

    const upsert = async (data: any) => {
        try {
            const res = await fetch("/api/upsert", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            })
            if (!res.ok) throw new Error("API Error")
        } catch (error) {
            alert("Something went wrong.")
        }
    }

    const retrieve = async (data: any) => {
        try {
            const res = await fetch("/api/upsert", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            })
            if (!res.ok) throw new Error("API Error")
        } catch (error) {
            alert("Something went wrong.")
        }
    }

    const appendPrompt = async (newPrompt: object) => {
        const lastQuestion = { role: "assistant", content: messages[messages.length - 1].content };
        await chat([...prompts, lastQuestion, newPrompt]);
        setPrompts((pre: any[]) => [...pre, lastQuestion, newPrompt]);
    }

    const startInterview = async (prompt: Array<any>) => {
        if (session?.user?.id) {
            try {
                await chat(prompt)
                setPrompts(prompt)
                setCallStatus("connected")
            } catch {
                alert("Something went wrong, Redirecting to home page., Try again")
                router.replace("/")
            }
        }
    }

    useEffect(() => {
        if (audioUrl) {
            const audio = new Audio(audioUrl)
            audio.play()
            if (!hasShownTranscription.current) {
                audio.addEventListener("ended", () => {
                    if (!hasShownTranscription.current) {
                        setShowTranscription(true)
                        hasShownTranscription.current = true
                    }
                })
            }
        }
    }, [audioUrl])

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
            (async () => {
                // if (!session) {
                //     signOut({ callbackUrl: "/onboardingFlow" });
                // }
                const res = await fetch(`/api/save-user?googleId=${session?.user?.id}`)
                const data = await res.json();
                const userProfile = {
                    technology: data.technology,
                    userProfile: {
                        techStack: data.technology, experience: data.experienceLevel, currentRole: "Full Stack Developer",
                        previousInteractions: "not available"
                    },
                    userName: "Vikram",
                }
                if (data) {
                    setSelectedTopic(data.technology)
                    startInterview(openingPrompt(userProfile));
                } else {
                    alert("User not found");
                    // signOut({ callbackUrl: "/onboardingFlow" })
                }
            })();
        }
    }, []);

    useEffect(() => {
        if (status === "loading") return
        if (!session) {
            router.replace("/onboardingFlow")
        }
    }, [session, status, router]);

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
                            appendPrompt={appendPrompt}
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