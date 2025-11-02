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
import { fetchWithTimeout, runWithSingleRetry } from "@/lib/fetchWithSingleRetry"
import { useInterviewStore } from "@/stores/interviewStore"

const maxQuestion = 8;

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
    const lastResponse = useRef<any>(null);
    const upsertTrack = useRef([]);
    const noOfQuestionAsked = useRef(0)
    const hasStarted = useRef(false)
    const isPlayingRef = useRef(false);
    const audioQueueRef = useRef<string[]>([]);
    const hasShownTranscription = useRef(false);
    const scrollAreaRef = useRef<HTMLDivElement>(null)
    const abortControllerRef = useRef<AbortController>(null);
    const streamMsgIdRef = useRef<string | null>(null);

    const lastRequestRef = useRef<{
        prompt: any; feedback: boolean; startingInterview: boolean;
        userData: any; isLastInteraction: boolean;
    } | null>(null);

    const { data: session, status } = useSession()

    const [retrying, setRetrying] = useState(false);
    const [showRetryDialog, setShowRetryDialog] = useState(false);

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
    const [showInstructions, setShowInstructions] = useState(true);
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

            if (isFinalInteractionRef.current) {
                redirectToFeedbackPage();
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
            router.replace("/");
            return;
        }
        if (callStatus === "connected") {
            setShowEndCallConfirm(true);
            setPendingEndCall(() => () => {
                setCallStatus("ended");
                router.replace("/");
            });
            return;
        }
        setCallStatus("ended");
        router.replace("/");
    };

    const handleToggleMute = () => setIsMuted((prev) => !prev)
    const handleToggleTranscription = () => setShowTranscription((prev) => !prev)

    const handleAddMessage = (
        content: string,
        isInterviewer = false,
        id: string | false = false,
    ) => {
        if (id) {
            const idStr = String(id);
            setMessages(prev => {
                const idx = prev.findIndex(msg => msg.id === idStr);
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
            lastResponse.current = content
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
        // console.log("in here noOfQuestionAsked", noOfQuestionAsked.current)
        // console.log("maxQuestion =", maxQuestion);
        if (noOfQuestionAsked.current >= maxQuestion) {
            await feedback();
            return;
        }
        const lastMsg = messages[messages.length - 1];
        if (!lastMsg) return;
        const lastQuestion = { role: "assistant", content: lastMsg.content };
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

        setPrompts((pre: any[]) => [...pre, lastQuestion, newPrompt]);

        upsertTrack.current = [...upsertTrack.current, { question: lastQuestion.content, answer: newPrompt.content }]
    }

    const startChatStream = async (
        prompt: any,
        feedback = false,
        startingInterview = false,
        userData: any,
        isLastInteraction = false
    ) => {
        setIsThinking(true);
        lastRequestRef.current = { prompt, feedback, startingInterview, userData, isLastInteraction };
        const controller = new AbortController();
        abortControllerRef.current = controller;

        audioQueueRef.current = [];
        isPlayingRef.current = false;

        let completeResponse = "";
        const id = Math.floor(100000 + Math.random() * 900000);

        const handleStream = async (res: Response) => {
            const reader = res.body!.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            const idStr = String(id);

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
                                    if (callStatus !== "connected") {
                                        setCallStatus("connected");
                                    }
                                    handleAddMessage(data.content, true, idStr);
                                    completeResponse = completeResponse + data.content;
                                    setIsThinking(false);
                                    if (!streamMsgIdRef.current) streamMsgIdRef.current = idStr;
                                    break;

                                case "audio_chunk":
                                    audioQueueRef.current.push(data.audioUrl);
                                    if (!isPlayingRef.current) {
                                        playNextAudio();
                                    }
                                    break;

                                case "error":
                                    setStatusMsg(`Error: ${data.message}`);
                                    setIsThinking(false);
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
                                    }
                                    streamMsgIdRef.current = null;
                                    break;

                                default:
                                    break;
                            }
                        } catch {
                            showToast("Something went wrong! Try again.", "error");
                        }
                    }
                }
            }

            reader.releaseLock();
        };

        const callAPI = () =>
            fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
                body: JSON.stringify({
                    prompt,
                    feedback,
                    startingInterview,
                    userData,
                    isLastInteraction,
                }),
            });

        // ---- first attempt ----
        try {
            if (streamMsgIdRef.current) {
                setMessages(prev => prev.filter(m => m.id !== streamMsgIdRef.current));
                streamMsgIdRef.current = null;
            }
            // in Retry onClick (before startChatStream)
            audioQueueRef.current = [];
            isPlayingRef.current = false;
            if (typeof window !== "undefined") {
                const audios = document.getElementsByTagName("audio");
                for (let i = 0; i < audios.length; i++) { audios[i].pause(); audios[i].src = ""; }
            }

            const res = await callAPI();
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await handleStream(res);
        } catch (err) {
            if (controller.signal.aborted) return;

            // show retry status + set call status
            setStatusMsg("Hmm, connection lost. Retrying…");
            setCallStatus("connecting");
            setRetrying(true);

            // wait 2s and retry once
            await new Promise((r) => setTimeout(r, 2000));

            try {
                const retryRes = await callAPI();
                if (!retryRes.ok) throw new Error(`HTTP ${retryRes.status}`);

                // retry succeeded
                setRetrying(false);
                setStatusMsg(null);
                setCallStatus("connected");
                await handleStream(retryRes);
            } catch (retryErr) {
                setRetrying(false);
                // retry failed -> show dialog
                setIsThinking(false);
                setShowRetryDialog(true);
                setStatusMsg("Connection failed. Please try again.");
            }
        }
    };

    const startInterview = async (userData: any) => {
        if (session?.user?.id) {
            try {
                await startChatStream([], false, true, userData)
            } catch {
                showToast("Something went wrong, Redirecting to home page., Try again", "error")
                router.replace("/")
            }
        }
    }

    const storeNextInterviewInstruction = (conversationHistory: any[]) => {
        (async () => {
            // console.log("[next-instruction] start", { time: Date.now() });
            try {
                const payload = {
                    googleId: session?.user?.id,
                    userName: userProfile?.name,
                    technology: userProfile?.technology,
                    experienceYears: userProfile?.experienceLevel,
                    targetCompany: userProfile?.targetCompany,
                    interviewFocus: userProfile?.interviewFocus,
                    fullConversation: conversationHistory,
                    previousInstruction: JSON.stringify(userProfile?.instruction) || null,
                };

                if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
                    try {
                        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
                        const ok = navigator.sendBeacon("/api/next-instruction", blob);
                        // console.log("[next-instruction] sendBeacon returned:", ok);
                        if (ok) return;
                    } catch (beaconErr) {
                        console.warn("[next-instruction] sendBeacon threw:", beaconErr);
                    }
                }

                // console.log("[next-instruction] falling back to fetch");

                const execOnce = async () => {
                    // console.log("[next-instruction] fetch attempt start");
                    const res = await fetchWithTimeout("/api/next-instruction", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                        keepalive: true,
                    }, 6000);
                    // console.log("[next-instruction] fetch attempt done, status:", res.status);
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res;
                };

                await runWithSingleRetry(execOnce, 1200);
                // console.log("[next-instruction] finished runWithSingleRetry");
            } catch (err) {
                console.error("[next-instruction] failed after one retry:", err);
            }
        })();
    };

    const redirectToFeedbackPage = () => {
        const conversationToStore: { role: "assistant" | "user"; content: string }[] = messages.map((item) => ({
            role: item.sender === "interviewer" ? "assistant" : "user",
            content: item.content,
        }));

        useInterviewStore.getState().setEntireConversation(conversationToStore);

        const userData = { ...userProfile, avatarUrl: session?.user?.image };
        useInterviewStore.getState().setUserProfile(userData);

        storeNextInterviewInstruction([...conversationToStore, { role: "user", content: lastResponse.current }]);

        router.replace("/feedback");
    };

    const feedback = async () => {
        if (isEnded.current) return;
        isEnded.current = true;
        setRecordingStatus("ended");
        const entireConversation: { role: "assistant" | "user"; content: string; }[] = []
        // console.log("FeedBack ++++++++++++++++++++++++++++++++++++++++++ +++ ========", messages)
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
                await res.json();
                setCreditsDeducted(true);
            } else if (res.status === 402) {
                const data = await res.json();
                showToast(`Insufficient balance. You have ${data.balance.toFixed(2)}. Please add more credits to continue`, "info");
                handleEndCall();
            } else {
                showToast("Payment couldn’t be processed from your wallet. Redirecting you to the home page. Please try again.", "error")
                router.replace("/");
            }
        } catch (_) {
            showToast("Payment couldn’t be processed from your wallet. Redirecting you to the home page. Please try again.", "error")
            router.replace("/");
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
        if (showInstructions) return;
        if (hasStarted.current) return;

        hasStarted.current = true;

        (async () => {
            if (!session?.user?.id) {
                router.replace("/");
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
                    "• Lose your $0.2 credits\n" +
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

    useEffect(() => {
        // Ensure there is something to pop back from
        window.history.pushState(null, "", window.location.href);

        const onPopState = (e: PopStateEvent) => {
            e.preventDefault?.();           // harmless in most browsers
            // Soft redirect (SPA). If this ever fails, fall back to full reload.
            try {
                router.replace("/");
            } catch {
                window.location.replace("/"); // hard redirect fallback
            }
        };

        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, [router]);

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
            <AlertDialog open={showRetryDialog} onOpenChange={setShowRetryDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Connection Failed</AlertDialogTitle>
                        <AlertDialogDescription>
                            We couldn’t reconnect to Emily after retrying. Would you like to try again?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction
                            disabled={retrying}
                            onClick={async () => {
                                setShowRetryDialog(false);
                                abortControllerRef.current?.abort();
                                const args = lastRequestRef.current;
                                if (args) {
                                    await startChatStream(args.prompt, args.feedback, args.startingInterview, args.userData, args.isLastInteraction);
                                } else {
                                    showToast("Something went wrong. Redirecting to home page. Try again.", "error");
                                    setCallStatus("ended");
                                    router.replace("/");
                                }
                            }}
                        >
                            Retry
                        </AlertDialogAction>
                        <AlertDialogCancel
                            onClick={() => {
                                setShowRetryDialog(false);
                                setCallStatus("ended");
                                router.replace("/");
                            }}
                        >
                            End Interview
                        </AlertDialogCancel>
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