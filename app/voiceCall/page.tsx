"use client"

import { useState, useEffect, useRef } from "react"
import VoiceCallInterface from "@/components/voice-call-interface"
import TranscriptionPanel from "@/components/transcription-panel"
import VoiceWidget from "@/components/voice-widget"
import CodeInputModal from "@/components/code-input-modal"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { endingNotePrompt, openingPrompt } from "@/lib/prompts"

const timeOutTime = 180; //Sec

type StreamMessage =
    | { type: "status"; message: string }
    | { type: "text_chunk"; content: string }
    | { type: "tts_progress"; text: string }
    | { type: "audio_chunk"; audioUrl: string; text: string }
    | { type: "complete"; message: string }
    | { type: "error"; message: string };

export default function Home() {
    const router = useRouter();

    const isEnded = useRef(false);
    const upsertTrack = useRef([]);
    const hasStarted = useRef(false)
    const isPlayingRef = useRef(false);
    const audioQueueRef = useRef<string[]>([]);
    const hasShownTranscription = useRef(false)
    const scrollAreaRef = useRef<HTMLDivElement>(null)
    const abortControllerRef = useRef<AbortController>(null);

    const { data: session, status } = useSession()

    const [messages, setMessages] = useState<
        Array<{
            id: string
            sender: "interviewer" | "interviewee"
            content: string
            timestamp: Date
        }>
    >([])
    const [isMuted, setIsMuted] = useState(false)
    const [elapsedTime, setElapsedTime] = useState(0)
    const [prompts, setPrompts] = useState<any[]>([]);
    const [codeAttached, setCodeAttached] = useState<string | false>(false);

    const [userProfile, setUserProfile] = useState<any>(null)
    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
    const [statusMsg, setStatusMsg] = useState<string | null>(null);
    const [showTranscription, setShowTranscription] = useState(false)
    const [selectedTopic, setSelectedTopic] = useState('React Native')
    const [callStatus, setCallStatus] = useState<"connecting" | "connected" | "ended">("connecting")
    const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "ready" | "sending" | "transcribing">(
        "idle",
    )

    const playNextAudio = () => {
        const nextUrl = audioQueueRef.current.shift();
        if (!nextUrl) {
            isPlayingRef.current = false;
            if (!hasShownTranscription.current) {
                setShowTranscription(true)
                hasShownTranscription.current = true
            }
            return;
        }
        isPlayingRef.current = true;
        const audio = new Audio(nextUrl);
        audio.onended = () => {
            playNextAudio();
        };
        audio.onerror = (e) => {
            console.error("Audio playback error:", e);
            playNextAudio();
        };
        audio.play().catch((err) => {
            console.error("Audio.play() failed:", err);
            playNextAudio();
        });
    };

    const handleEndCall = async () => {
        setCallStatus("ended")
        router.push("/")
    }

    const handleToggleMute = () => setIsMuted((prev) => !prev)
    const handleToggleTranscription = () => setShowTranscription((prev) => !prev)

    const handleAddMessage = (
        content: string,
        isInterviewer = false,
        id: number | false = false,
    ) => {
        if (id) {
            const idStr = id;
            setMessages((prev: any) => {
                const idx = prev.findIndex((msg: any) => msg.id === idStr);
                if (idx !== -1) {
                    return prev.map((msg: any, i: any) =>
                        i === idx
                            ? {
                                ...msg,
                                content: msg.content + content,
                            }
                            : msg
                    );
                } else {
                    return [
                        ...prev,
                        {
                            id: idStr,
                            sender: isInterviewer ? "interviewer" : "interviewee",
                            content,
                            timestamp: new Date()
                        },
                    ];
                }
            });
        } else {
            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now().toString(),
                    sender: isInterviewer ? "interviewer" : "interviewee",
                    content,
                    timestamp: new Date()
                },
            ]);
        }
    };

    const handleAddCodeSnippet = async (code: string) => {
        setIsCodeModalOpen(false)
        if (recordingStatus === "idle") {
            handleAddMessage(`
\`\`\`javascript
${code}
\`\`\``, false, false)
            await appendPrompt({
                role: "user",
                content: `Here is the code I wrote:
                \`\`\`javascript
                ${code}
                \`\`\``
            })
        } else {
            setCodeAttached(code)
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
            alert("Upsert Went wrong!")
        }
    }

    const retrieve = async (data: any) => {
        try {
            const res = await fetch("/api/query", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            })
            if (!res.ok) throw new Error("API Error")
            return res
        } catch (error) {
            alert("Something went wrong.")
        }
    }

    const upsertDocuments = async () => {
        if (upsertTrack.current.length >= 1) {
            try {
                const data = {
                    qna: upsertTrack.current,
                    metadata: {
                        userId: session?.user?.id,
                        // topic: selectedTopic
                    },
                    userId: session?.user?.id
                }
                await upsert(data);
                upsertTrack.current = [];
            } catch (error) {
                console.log("Upsert Error");
            }
        }
    }

    const ragImplementation = async (question: String) => {
        const data = {
            queryText: question,
            userId: session?.user?.id,
        }
        const res = await retrieve(data);
        const queriedText = await res.json();
        const memoryInsights = queriedText.results.map((item: { pageContent: string; metadata: { answer: string } }, idx: number) => {
            const q = item?.pageContent?.trim();
            const a = item?.metadata?.answer?.trim();
            return `${idx + 1}. ${userProfile?.name || "You"} answered: "${a}" when asked: "${q}"`;
        });
        const memory = memoryInsights.join('\n');

        if (!userProfile) return; // Wait for profile to load

        const ragIncludedInSystemPrompt = openingPrompt({
            technology: userProfile.technology?.[0],
            userProfile: {
                techStack: userProfile.technology?.join(", ") || "",
                experience: userProfile.experienceLevel,
            },
            userName: userProfile.name,
            targetCompany: userProfile.targetCompany || "",
            memory,
        });
        setPrompts((pre: any[]) => [
            ...ragIncludedInSystemPrompt,
            ...pre.slice(1)
        ]);
    }

    const appendPrompt = async (newPrompt: { role: string; content: string }) => {
        console.log("In chat ===", elapsedTime)
        if (elapsedTime >= timeOutTime) {
            await feedback();
            return;
        }
        const lastQuestion = { role: "assistant", content: messages[messages.length - 1].content };
        const content = `Here is the code I wrote:
        \`\`\`javascript
        ${codeAttached}
        \`\`\``

        if (codeAttached) {
            newPrompt = { ...newPrompt, content: newPrompt.content + content }
            setCodeAttached(null);
        }

        await startChatStream([...prompts, lastQuestion, newPrompt])
        if (prompts?.length > 5) {
            setPrompts((pre: any[]) => [pre[0], ...pre.slice(pre.length - 5, pre.length), lastQuestion, newPrompt]);
        } else {
            setPrompts((pre: any[]) => [...pre, lastQuestion, newPrompt]);
        }

        upsertTrack.current = [...upsertTrack.current, { question: lastQuestion.content, answer: newPrompt.content }]
    }

    const startInterview = async (prompt: Array<any>) => {
        if (session?.user?.id) {
            try {
                await startChatStream(prompt)
                setPrompts(prompt)
            } catch {
                alert("Something went wrong, Redirecting to home page., Try again")
                router.replace("/")
            }
        }
    }

    const startChatStream = async (prompt: any) => {
        const controller = new AbortController();
        abortControllerRef.current = controller;

        setStatusMsg("Connecting…");

        audioQueueRef.current = [];
        isPlayingRef.current = false;

        let completeResponse = "";
        const id = Math.floor(100000 + Math.random() * 900000);

        fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({ prompt }),
        })
            .then(async (res) => {
                if (!res.ok) {
                    setStatusMsg(`Error: ${res.status} ${res.statusText}`);
                    return;
                }

                const reader = res.body!.getReader();
                const decoder = new TextDecoder();
                let buffer = "";

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });

                    const parts = buffer.split("\n\n");
                    buffer = parts.pop()!;
                    for (const part of parts) {
                        const lines = part.split(/\r?\n/);
                        for (const line of lines) {
                            if (!line.startsWith("data:")) continue;
                            const jsonStr = line.slice("data:".length).trim();
                            try {
                                const data = JSON.parse(jsonStr) as StreamMessage;
                                switch (data.type) {
                                    case "status":
                                        setStatusMsg(data.message);
                                        break;
                                    case "text_chunk":
                                        handleAddMessage(data.content, true, id);
                                        completeResponse = completeResponse + data.content;
                                        break;
                                    case "audio_chunk":
                                        audioQueueRef.current.push(data.audioUrl);
                                        if (!isPlayingRef.current) {
                                            playNextAudio();
                                            if (callStatus !== "connected") {
                                                setCallStatus("connected")
                                            }
                                        }
                                        break;
                                    case "error":
                                        console.error("Server error:", data.message);
                                        setStatusMsg(`Error: ${data.message}`);
                                        break;
                                    case "complete":
                                        setStatusMsg("✅ Complete");
                                        ragImplementation(completeResponse);
                                        break;
                                    default:
                                        break;
                                }
                            } catch (e) {
                                console.error("Failed to JSON.parse SSE data:", e, jsonStr);
                            }
                        }
                    }
                }
                reader.releaseLock();
            })
            .catch((err) => {
                if (controller.signal.aborted) {
                    console.log("Fetch aborted");
                } else {
                    console.error("Fetch error:", err);
                    setStatusMsg(`Connection error: ${err}`);
                }
            });
    }

    const feedback = async () => {
        console.log("In here ===", feedback)
        if (isEnded.current) return;
        isEnded.current = true;
        const endingSystemPrompt = endingNotePrompt("Vikram");
        const entireConversation: { role: string; content: string }[] = [endingSystemPrompt]
        messages.forEach(item => {
            if (item.sender === "interviewer") {
                entireConversation.push({
                    role: "assistant",
                    content: item.content,
                })
            } else {
                entireConversation.push({
                    role: "user",
                    content: item.content,
                })
            }
        })
        await startChatStream(entireConversation);
    }

    const openCode = (code: string) => {
        setIsCodeModalOpen(true)
    }

    useEffect(() => {
        if (scrollAreaRef.current) {
            const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
            if (scrollElement) {
                scrollElement.scrollTop = scrollElement.scrollHeight
            }
        }
    }, [messages])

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
                const res = await fetch(`/api/save-user?googleId=${session?.user?.id}`)
                const data = await res.json();
                // Use all dynamic fields from Firebase
                const userProfileData = {
                    email: data.email,
                    experienceLevel: data.experienceLevel,
                    image: data.image,
                    name: data.name,
                    technology: data.technology,
                    targetCompany: data.targetCompany,
                };
                setSelectedTopic(data.technology?.[0]);
                if (data) {
                    startInterview(
                        openingPrompt({
                            technology: userProfileData.technology?.[0],
                            userProfile: {
                                techStack: userProfileData.technology?.join(", ") || "",
                                experience: userProfileData.experienceLevel,
                            },
                            userName: userProfileData.name,
                            targetCompany: userProfileData.targetCompany || "",
                            memory: "",
                        })
                    );
                    setUserProfile(userProfileData);
                } else {
                    alert("User not found");
                }
            })();
        }
    }, [session]);

    useEffect(() => {
        if (status === "loading") return
        if (!session) {
            router.replace("/onboardingFlow")
        }
    }, [session, status, router]);

    useEffect(() => {
        return () => {
            upsertDocuments()
        }
    }, [])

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
                            onOpenCodeModal={(code: string) => openCode(code)}
                            onAddMessage={handleAddMessage}
                            appendPrompt={appendPrompt}
                            statusMsg={statusMsg}
                            callStatus={callStatus}
                            recordingStatus={recordingStatus}
                            setRecordingStatus={setRecordingStatus}
                            codeAttached={codeAttached}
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
                    codeAttached={codeAttached}
                    onClose={() => {
                        setIsCodeModalOpen(false)
                    }}
                    onCancel={() => {
                        setIsCodeModalOpen(false)
                        setCodeAttached(false)
                    }}
                    onSubmit={handleAddCodeSnippet}
                    onChange={(value: string) => setCodeAttached(value)}
                    recordingStatus={recordingStatus}
                />
            </div>
        </main>
    )
}