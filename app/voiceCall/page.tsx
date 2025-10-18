"use client"

import { useState, useEffect, useRef } from "react"
import VoiceCallInterface from "@/components/voice-call-interface"
import TranscriptionPanel from "@/components/transcription-panel"
import VoiceWidget from "@/components/voice-widget"
import CodeInputModal from "@/components/code-input-modal"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogAction,
    AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/toast";
import InterviewInstructionsModal from "@/components/InterviewInstructionsModal"

const maxQuestion = 10;

type StreamMessage =
    | { type: "status"; message: string }
    | { type: "text_chunk"; content: string }
    | { type: "tts_progress"; text: string }
    | { type: "audio_chunk"; audioUrl: string; text: string }
    | { type: "complete"; message: string }
    | { type: "error"; message: string };

export default function Home() {
    const router = useRouter();
    const { showToast } = useToast();

    const isEnded = useRef(false);
    const upsertTrack = useRef([]);
    const noOfQuestionAsked = useRef(0)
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
    const [statusMsg, setStatusMsg] = useState<string | null>(null);
    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false)
    const [showTranscription, setShowTranscription] = useState(false)
    const [callStatus, setCallStatus] = useState<"connecting" | "connected" | "ended">("connecting")
    const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "ready" | "sending" | "transcribing" | "ended">(
        "idle",
    )
    const [creditsDeducted, setCreditsDeducted] = useState(false)
    const [showEndCallConfirm, setShowEndCallConfirm] = useState(false);
    const [pendingEndCall, setPendingEndCall] = useState<null | (() => void)>(null);
    const [isThinking, setIsThinking] = useState(false);

    const isFinalInteractionRef = useRef(false);

    const playNextAudio = () => {
        if (abortControllerRef.current?.signal.aborted) {
            audioQueueRef.current = [];
            isPlayingRef.current = false;
            return;
        }
        const nextUrl = audioQueueRef.current.shift();
        if (!nextUrl) {
            isPlayingRef.current = false;
            if (!hasShownTranscription.current) {
                setShowTranscription(true)
                hasShownTranscription.current = true
            }

            // ✅ Redirect here when all audio has finished
            if (isFinalInteractionRef.current) {
                redirectToFeedbackPage(prompts);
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
        if (callStatus === "connected" && recordingStatus === "ended") {
            setCallStatus("ended");
            router.push("/");
            return;
        }
        if (callStatus === "connected") {
            setShowEndCallConfirm(true);
            setPendingEndCall(() => () => {
                setCallStatus("ended");
                router.push("/");
            });
            return;
        }
        setCallStatus("ended");
        router.push("/");
    };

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
        } catch (_) {
            console.log("Upsert Went Wrong")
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
        } catch (_) {
            console.log("Error in retrieve")
        }
    }

    const upsertDocuments = async () => {
        if (upsertTrack.current.length >= 1) {
            try {
                const data = {
                    qna: upsertTrack.current,
                    metadata: {
                        userId: session?.user?.id,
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

    const ragImplementation = async (question: string) => {
        if (!session?.user?.id) return;
        try {
            const data = { queryText: question, userId: session.user.id };
            const res = await retrieve(data);
            const queriedText = await res?.json();

            const results: any[] = Array.isArray(queriedText?.results) ? queriedText.results : [];

            if (!results.length) {
                setUserProfile((prev: any) => ({ ...(prev || {}), memory: "" }));
                return;
            }

            // Keep at most 5 items, and be defensive about field names
            const memoryInsights = results.slice(0, 5).map((item, idx) => {
                const q = (item.question || item.pageContent || "").toString().trim();
                const a = (item.answer || item.metadata?.answer || "").toString().trim();
                const id = item.id || item.firebaseId || `item-${idx + 1}`;
                return `${idx + 1}. (${id}) ${userProfile?.name || "You"} answered: "${a}" when asked: "${q}"`;
            });

            const memory = memoryInsights.join("\n");

            setUserProfile((prev: any) => ({
                ...(prev || {}),
                memory,
            }));
        } catch (err) {
            console.error("ragImplementation error:", err);
        }
    };

    const appendPrompt = async (newPrompt: { role: string; content: string }) => {
        console.log("in here noOfQuestionAsked", noOfQuestionAsked.current)
        console.log("maxQuestion =", maxQuestion);
        if (noOfQuestionAsked.current >= maxQuestion) {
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

        const userData = {
            technology: userProfile.technology,
            userProfile: {
                techStack: userProfile.technology?.join(", ") || "",
                experience: userProfile.experienceLevel,
            },
            userName: userProfile.name,
            targetCompany: userProfile.targetCompany || "",
            interviewFocus: userProfile.interviewFocus,
            memory: userProfile?.memory || "",
            instruction: userProfile?.instruction
        }

        await startChatStream([...prompts, lastQuestion, newPrompt], false, false, userData)
        if (prompts?.length > 5) {
            setPrompts((pre: any[]) => [pre[0], ...pre.slice(pre.length - 5, pre.length), lastQuestion, newPrompt]);
        } else {
            setPrompts((pre: any[]) => [...pre, lastQuestion, newPrompt]);
        }

        upsertTrack.current = [...upsertTrack.current, { question: lastQuestion.content, answer: newPrompt.content }]
    }

    const startInterview = async (userData: any) => {
        if (session?.user?.id) {
            try {
                await startChatStream([], false, true, userData)
                // setPrompts(prompt)
            } catch {
                showToast("Something went wrong, Redirecting to home page., Try again", "error")
                router.replace("/")
            }
        }
    }

    const startChatStream = async (prompt: any, feedback = false, startingInterview = false, userData: any, isLastInteraction = false) => {
        setIsThinking(true);
        const controller = new AbortController();
        abortControllerRef.current = controller;

        audioQueueRef.current = [];
        isPlayingRef.current = false;

        let completeResponse = "";
        const id = Math.floor(100000 + Math.random() * 900000);

        fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({ prompt, feedback, startingInterview, userData, isLastInteraction }),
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
                                        // Hide loading state as soon as text starts appearing
                                        setIsThinking(false);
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
                                        setStatusMsg(`Error: ${data.message}`);
                                        setIsThinking(false);
                                        showToast("Something went wrong! Try again.", "error")
                                        break;
                                    case "complete":
                                        setStatusMsg("✅ Complete");
                                        noOfQuestionAsked.current = noOfQuestionAsked.current + 1;
                                        ragImplementation(completeResponse);
                                        if (!creditsDeducted && !feedback) {
                                            await deductCredits();
                                        }
                                        if (isLastInteraction) {
                                            isFinalInteractionRef.current = true;
                                            redirectToFeedbackPage(prompts);
                                        }
                                        break;
                                    default:
                                        break;
                                }
                            } catch (_) {
                                showToast("Something went wrong! Try again.", "error")
                            }
                        }
                    }
                }
                reader.releaseLock();
            })
            .catch((err) => {
                if (controller.signal.aborted) {
                } else {
                    console.error("Fetch error:", err);
                    setStatusMsg(`Connection error: ${err}`);
                    setIsThinking(false);
                    showToast("Something went wrong! Try again.", "error")
                }
            });
    }

    const storeNextInterviewInstruction = async (conversationHistory: any[]) => {
        try {
            const payload = {
                googleId: session?.user?.id,
                userName: userProfile?.name,
                technology: userProfile?.technology,
                experienceYears: userProfile?.experienceLevel,
                targetCompany: userProfile?.targetCompany,
                interviewFocus: userProfile?.interviewFocus,
                fullConversation: conversationHistory,
                previousInstruction: JSON.stringify(userProfile?.instruction) || null
            };
            fetch("/api/next-instruction", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            }).catch(() => { });
        } catch (err) {
            console.log("error in nextInstruction")
        }
    };


    const redirectToFeedbackPage = (entireConversation: any) => {
        const userData = { ...userProfile, avatarUrl: session?.user?.image }

        const params = new URLSearchParams({
            userProfile: JSON.stringify(userData),
            entireConversation: JSON.stringify(entireConversation),
        });

        storeNextInterviewInstruction(entireConversation);

        router.replace(`/feedback?${params.toString()}`);
    }

    const feedback = async () => {
        if (isEnded.current) return;
        isEnded.current = true;
        setRecordingStatus("ended")
        const entireConversation: { role: "assistant" | "user"; content: string; }[] = []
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

        const userData = {
            technology: userProfile.technology,
            userProfile: {
                techStack: userProfile.technology?.join(", ") || "",
                experience: userProfile.experienceLevel,
            },
            userName: userProfile.name,
            targetCompany: userProfile.targetCompany || "",
            interviewFocus: userProfile.interviewFocus,
            memory: userProfile?.memory || "",
            instruction: userProfile?.instruction
        }
        await startChatStream(entireConversation, false, false, userData, true);
    }

    const openCode = () => {
        setIsCodeModalOpen(true)
    }

    const deductCredits = async () => {
        if (creditsDeducted) return;

        try {
            const res = await fetch('/api/deduct-credits', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            });

            if (res.ok) {
                const data = await res.json();
                setCreditsDeducted(true);
            } else if (res.status === 402) {
                const data = await res.json();
                showToast(`Insufficient balance. You have ${data.balance.toFixed(2)}. Please add more credits to continue`, "info");
                handleEndCall();
            } else {
                console.log("Failed to deduct Credit")
            }
        } catch (_) {
            console.log("Error deducting credits");
        }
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
            router.replace("/getstarted")
        }
    }, [session, status, router])

    useEffect(() => {
        if (showInstructions) return;
        if (hasStarted.current) return;

        hasStarted.current = true;

        (async () => {
            if (!session?.user?.id) {
                router.push("/");
                showToast("Session expired after reload. Please restart.", "info");
                return;
            }

            try {
                const res = await fetch(`/api/save-user?googleId=${session?.user?.id}`);
                const data = await res?.json();

                const userProfileData = {
                    email: data.email,
                    experienceLevel: data.experienceLevel,
                    image: data.image,
                    name: data.name,
                    technology: data.technology,
                    targetCompany: data.targetCompany,
                    interviewFocus: data.interviewFocus,
                    instruction: data?.nextInterviewInstruction
                };

                if (data) {
                    startInterview({
                        technology: userProfileData.technology,
                        userProfile: {
                            techStack: userProfileData.technology?.join(", ") || "",
                            experience: userProfileData.experienceLevel,
                        },
                        userName: userProfileData.name,
                        targetCompany: userProfileData.targetCompany || "",
                        interviewFocus: userProfileData.interviewFocus,
                        memory: userProfile?.memory || "",
                        instruction: data?.nextInterviewInstruction
                    });

                    setUserProfile(userProfileData);
                } else {
                    showToast("Something went wrong, Redirecting to home page., Try again", "error");
                    router.replace("/");
                }
            } catch (err) {
                console.error("Error loading user profile before interview:", err);
                showToast("Something went wrong, Redirecting to home page., Try again", "error");
                router.replace("/");
            }
        })();
    }, [session, router, showToast, startInterview, userProfile?.memory]);

    useEffect(() => {
        if (status === "loading") return
        if (!session) {
            router.replace("/getstarted")
        }
    }, [session, status, router]);

    useEffect(() => {
        return () => {
            upsertDocuments();
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            audioQueueRef.current = [];
            isPlayingRef.current = false;
            if (typeof window !== 'undefined') {
                const audios = document.getElementsByTagName('audio');
                for (let i = 0; i < audios.length; i++) {
                    audios[i].pause();
                    audios[i].src = '';
                }
            }
        }
    }, []);

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (callStatus === "connected") {
                const message =
                    "⚠️ Warning: If you leave the interview now, you will:\n" +
                    "• Lose your ₹10 credits\n" +
                    "• Not receive any interview feedback\n" +
                    "• Have to start a new interview session\n\n" +
                    "Are you sure you want to leave?";

                e.preventDefault();
                return message;
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [callStatus, creditsDeducted]);

    const [showInstructions, setShowInstructions] = useState(true);

    return (
        <>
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
                                callStatus={callStatus}
                                recordingStatus={recordingStatus}
                                setRecordingStatus={setRecordingStatus}
                                codeAttached={codeAttached}
                                isThinking={isThinking}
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
            <AlertDialog open={showEndCallConfirm} onOpenChange={setShowEndCallConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>⚠️ Leave Interview?</AlertDialogTitle>
                        <AlertDialogDescription>
                            If you leave the interview now, you will:<br />
                            • Lose your ₹10 credits<br />
                            • Not receive any interview feedback<br />
                            • Have to start a new interview session<br /><br />
                            Are you sure you want to leave?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => {
                            setShowEndCallConfirm(false);
                            if (pendingEndCall) pendingEndCall();
                        }}>
                            Leave
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => setShowEndCallConfirm(false)}
                        >
                            Close
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <InterviewInstructionsModal
                open={showInstructions}
                onConsent={() => setShowInstructions(false)}
            />
        </>
    )
}