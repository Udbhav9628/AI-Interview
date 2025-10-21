"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { ThumbsUp, ThumbsDown, BookOpen, ClipboardList, Star, Calendar, ChevronDown } from "lucide-react"
import FeedbackLoader from "@/components/FeedbackLoader"
import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation";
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
import { useInterviewStore } from "@/stores/interviewStore"
import { fetchWithTimeout, runWithSingleRetry } from "@/lib/fetchWithSingleRetry"

export interface FeedbackData {
    overallSummary: {
        strengths: string;
        areasForImprovement: string;
    };
    questionFeedback: Array<{
        id: number;
        question: string;
        score: number;
        maxScore: number;
        analysis: {
            strengths: string;
            areasForImprovement: string;
        };
    }>;
    recommendations: string[];
}

export const parseFeedbackResponse = (
    response: string
): FeedbackData | null => {
    try {
        const cleanedResponse = response
            .replace(/```json\s*\n?/g, "")
            .replace(/```\s*\n?/g, "")
            .trim();

        const parsed = JSON.parse(cleanedResponse);

        if (
            !parsed.overallSummary ||
            !parsed.questionFeedback ||
            !Array.isArray(parsed.questionFeedback) ||
            !parsed.recommendations ||
            !Array.isArray(parsed.recommendations)
        ) {
            throw new Error("Invalid structure");
        }

        for (const feedback of parsed.questionFeedback) {
            if (
                !feedback.id ||
                !feedback.question ||
                typeof feedback.score !== "number" ||
                typeof feedback.maxScore !== "number" ||
                !feedback.analysis ||
                !feedback.analysis.strengths ||
                !feedback.analysis.areasForImprovement
            ) {
                throw new Error("Invalid question feedback structure");
            }
        }

        return parsed as FeedbackData;
    } catch (error) {
        console.error("Failed to parse feedback response:", error);
        return null;
    }
};

const ScoreIndicator = ({ score, maxScore }: { score: number; maxScore: number }) => {
    const percentage = (score / maxScore) * 100
    const getScoreColor = (score: number, maxScore: number) => {
        const ratio = score / maxScore
        if (ratio >= 0.8) return "bg-emerald-500"
        if (ratio >= 0.6) return "bg-amber-500"
        return "bg-rose-500"
    }

    return (
        <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                    className={`h-full transition-all duration-700 ${getScoreColor(score, maxScore)}`}
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <div className={`px-2 py-1 rounded-full text-xs font-semibold text-white ${getScoreColor(score, maxScore)}`}>
                {score}/{maxScore}
            </div>
        </div>
    )
}

interface UserData {
    technology: string[];
    userProfile: {
        techStack: string;
        experience: string;
    };
    userName: string;
    targetCompany: string;
    interviewFocus: string;
    memory: string;
    interviewDate: string;
    image?: string;
}

export default function InterviewFeedbackPage() {
    const router = useRouter();

    const [retrying, setRetrying] = useState(false);
    const [showRetryDialog, setShowRetryDialog] = useState(false);
    const abortControllerRef = useRef<AbortController | null>(null);

    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState<UserData | null>(null)
    const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);

    const fetchFeedback = async () => {
        setLoading(true);
        setShowRetryDialog(false);

        const execOnce = async () => {
            const { userProfile, entireConversation } = useInterviewStore.getState();

            if (!userProfile || entireConversation.length === 0) {
                console.error("Missing data in store — navigate back to interview");
                router.replace("/");
                return;
            }

            const interviewDate = new Date().toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
            });

            const computedUserData = {
                technology: userProfile?.technology || [],
                userProfile: {
                    techStack: userProfile?.technology?.join(", ") || "",
                    experience: userProfile?.experienceLevel || "",
                },
                userName: userProfile?.name || "",
                targetCompany: userProfile?.targetCompany || "",
                interviewFocus: userProfile?.interviewFocus || "",
                memory: userProfile?.memory || "",
                image: userProfile?.image || null,
            };

            setUserData({ ...computedUserData, interviewDate });

            abortControllerRef.current?.abort();
            abortControllerRef.current = new AbortController();

            const res = await fetchWithTimeout(
                "/api/chat",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    signal: abortControllerRef.current.signal,
                    body: JSON.stringify({
                        prompt: entireConversation,
                        feedback: true,
                        startingInterview: false,
                        userData: computedUserData,
                    }),
                },
                15000
            );

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const reader = res.body?.getReader();
            if (!reader) throw new Error("No response body reader available");

            const decoder = new TextDecoder();
            let feedbackText = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split("\n");

                for (const line of lines) {
                    if (!line.startsWith("data: ")) continue;
                    try {
                        const data = JSON.parse(line.slice(6));
                        if (data.type === "text_chunk" && data.content) {
                            feedbackText += data.content;
                        } else if (data.type === "complete") {
                            const parsed = parseFeedbackResponse(feedbackText);
                            if (parsed) {
                                setFeedbackData(parsed);
                            } else {
                                throw new Error("Feedback response invalid");
                            }
                            return;
                        }
                    } catch (parseErr) {
                        console.warn("Failed to parse SSE line:", line, parseErr);
                    }
                }
            }

            throw new Error("SSE ended without completion");
        };

        try {
            await runWithSingleRetry(execOnce);
        } catch (err) {
            console.error("Feedback fetch failed after one retry:", err);
            setShowRetryDialog(true);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        history.pushState(null, "", location.href);

        const onPop = (e: PopStateEvent) => {
            e.preventDefault();
            router.replace("/")
        };

        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);

    useEffect(() => {
        fetchFeedback();
    }, [])

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    if (loading) {
        return (
            <FeedbackLoader />
        )
    }

    if (feedbackData) {
        return (
            <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'hsl(var(--background))' }}>
                <div className="mx-auto max-w-4xl space-y-8">
                    {/* Header Section */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-8 text-white shadow-xl">
                        <div className="absolute inset-0 bg-black/10"></div>
                        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
                            <div className="relative">
                                <Avatar className="h-24 w-24 border-4 border-white/20 shadow-lg ring-4 ring-white/10">
                                    {userData?.image ? <AvatarImage src={userData.image || "/placeholder.svg"} alt={userData?.userName || "User"} /> : <AvatarFallback className="bg-white/20 text-xl font-bold backdrop-blur text-white">
                                        {userData?.userName?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                                    </AvatarFallback>}
                                </Avatar>
                                <div className="absolute -bottom-1 -right-1 rounded-full bg-emerald-500 p-2 shadow-lg">
                                    <ThumbsUp className="h-4 w-4 text-white" />
                                </div>
                            </div>
                            <div className="text-center sm:text-left">
                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-white">{userData?.userName || "User"}</h1>
                                <p className="mt-2 text-xl text-white/90">Interview Feedback Report</p>
                                <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                                    <div className="border border-white/30 text-white hover:bg-white/10 px-3 py-1 rounded-md text-sm font-medium inline-flex items-center">
                                        <Calendar className="mr-1 h-3 w-3" />
                                        {userData?.interviewDate}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Overall Summary */}
                    <div className="overflow-hidden rounded-xl border border-gray-800 shadow-lg" style={{ backgroundColor: 'hsl(var(--card))' }}>
                        <div className="pb-6 px-6 pt-6 border-b border-gray-800">
                            <div className="flex items-center text-xl font-semibold" style={{ color: 'hsl(var(--card-foreground))' }}>
                                <div className="mr-3 rounded-full bg-indigo-600/20 p-2">
                                    <ClipboardList className="h-5 w-5 text-indigo-400" />
                                </div>
                                Overall Performance Summary
                            </div>
                        </div>
                        <div className="space-y-6 p-6">
                            <div className="group rounded-xl border border-emerald-600/30 bg-emerald-600/10 p-5 transition-all duration-200 hover:bg-emerald-600/15">
                                <h3 className="mb-3 flex items-center text-lg font-semibold text-emerald-400">
                                    <div className="mr-2 rounded-full bg-emerald-600/20 p-1.5">
                                        <ThumbsUp className="h-4 w-4 text-emerald-400" />
                                    </div>
                                    Strengths
                                </h3>
                                <p className="leading-relaxed text-emerald-300">{feedbackData.overallSummary.strengths}</p>
                            </div>
                            <div className="group rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 transition-all duration-200 hover:bg-amber-500/15">
                                <h3 className="mb-3 flex items-center text-lg font-semibold text-amber-400">
                                    <div className="mr-2 rounded-full bg-amber-500/20 p-1.5">
                                        <ThumbsDown className="h-4 w-4 text-amber-400" />
                                    </div>
                                    Areas for Growth
                                </h3>
                                <p className="leading-relaxed text-amber-300">{feedbackData.overallSummary.areasForImprovement}</p>
                            </div>
                        </div>
                    </div>

                    {/* Question Breakdown */}
                    <div className="overflow-hidden rounded-xl border border-gray-800 shadow-lg" style={{ backgroundColor: 'hsl(var(--card))' }}>
                        <div className="pb-6 px-6 pt-6 border-b border-gray-800">
                            <div className="flex items-center text-xl font-semibold" style={{ color: 'hsl(var(--card-foreground))' }}>
                                <div className="mr-3 rounded-full bg-purple-600/20 p-2">
                                    <BookOpen className="h-5 w-5 text-purple-400" />
                                </div>
                                Question-by-Question Analysis
                            </div>
                        </div>
                        <div className="p-0">
                            <Accordion type="multiple" className="w-full">
                                {feedbackData.questionFeedback.map((q, index) => (
                                    <AccordionItem
                                        value={`item-${index}`}
                                        key={q.id}
                                        className="border-b border-gray-800 last:border-b-0"
                                    >
                                        <AccordionTrigger className="group p-6 text-left hover:no-underline transition-colors duration-200" style={{ backgroundColor: 'transparent' }}>
                                            <div className="flex w-full items-start gap-6">
                                                <div className="flex-1 space-y-3">
                                                    <p className="font-medium text-base leading-relaxed pr-4" style={{ color: 'hsl(var(--card-foreground))' }}>
                                                        {q.question}
                                                    </p>
                                                    <div className="max-w-md">
                                                        <ScoreIndicator score={q.score} maxScore={q.maxScore} />
                                                    </div>
                                                </div>
                                                <ChevronDown className="h-5 w-5 text-gray-500 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="border-t border-gray-800 p-6" style={{ backgroundColor: 'hsl(var(--muted)/0.3)' }}>
                                            <div className="space-y-6">
                                                <div className="grid gap-4 md:grid-cols-2">
                                                    <div className="rounded-lg border border-emerald-600/30 bg-emerald-600/10 p-4">
                                                        <h4 className="mb-2 flex items-center text-sm font-semibold text-emerald-400">
                                                            <ThumbsUp className="mr-2 h-4 w-4" />
                                                            Strengths
                                                        </h4>
                                                        <p className="text-sm leading-relaxed text-emerald-300">{q.analysis.strengths}</p>
                                                    </div>
                                                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                                                        <h4 className="mb-2 flex items-center text-sm font-semibold text-amber-400">
                                                            <ThumbsDown className="mr-2 h-4 w-4" />
                                                            Improvement Areas
                                                        </h4>
                                                        <p className="text-sm leading-relaxed text-amber-300">
                                                            {q.analysis.areasForImprovement}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </div>
                    </div>

                    {/* Recommendations */}
                    <div className="overflow-hidden rounded-xl border border-gray-800 shadow-lg" style={{ backgroundColor: 'hsl(var(--card))' }}>
                        <div className="pb-6 px-6 pt-6 border-b border-gray-800">
                            <div className="flex items-center text-xl font-semibold" style={{ color: 'hsl(var(--card-foreground))' }}>
                                <div className="mr-3 rounded-full bg-blue-600/20 p-2">
                                    <BookOpen className="h-5 w-5 text-blue-400" />
                                </div>
                                Personalized Recommendations
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {feedbackData.recommendations.map((rec, index) => (
                                    <div key={index} className="flex items-start gap-4 rounded-lg bg-blue-600/10 border border-blue-600/20 p-4 transition-all duration-200 hover:bg-blue-600/15">
                                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/30 text-xs font-semibold text-blue-300">
                                            {index + 1}
                                        </div>
                                        <p className="leading-relaxed" style={{ color: 'hsl(var(--card-foreground))' }}>{rec}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Next Steps */}
                    <div className="overflow-hidden rounded-xl border border-gray-800 shadow-lg" style={{ backgroundColor: 'hsl(var(--card))' }}>
                        <div className="pb-6 px-6 pt-6 border-b border-gray-800">
                            <div className="flex items-center text-xl font-semibold" style={{ color: 'hsl(var(--card-foreground))' }}>
                                <div className="mr-3 rounded-full bg-indigo-600/20 p-2">
                                    <Star className="h-5 w-5 text-indigo-400" />
                                </div>
                                Ready for Your Next Challenge?
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="text-center space-y-4">
                                <p className="text-lg leading-relaxed" style={{ color: 'hsl(var(--card-foreground))' }}>
                                    Great work on this interview! Each practice session helps you grow stronger and more confident.
                                </p>
                                <p className="text-sm text-gray-400">
                                    Continue building momentum with another practice round
                                </p>
                                <div className="pt-4">
                                    <button onClick={() => {
                                        router.push("/voiceCall")
                                    }} className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-8 py-4 text-lg font-semibold text-white shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105 active:scale-95">
                                        <span className="relative z-10 flex items-center">
                                            Start Next Interview
                                            <ChevronDown className="ml-2 h-5 w-5 rotate-[-90deg] transition-transform duration-200 group-hover:translate-x-1" />
                                        </span>
                                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
                                    </button>
                                </div>
                                <div className="pt-2 text-xs text-gray-500">
                                    ✨ Each interview gets more tailored to your unique strengths and areas for growth
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <AlertDialog open={showRetryDialog} onOpenChange={setShowRetryDialog}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Connection Failed</AlertDialogTitle>
                            <AlertDialogDescription>
                                We couldn’t load your feedback after retrying. What would you like to do?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogAction
                                disabled={retrying}
                                onClick={async () => {
                                    setRetrying(true);
                                    setShowRetryDialog(false);
                                    await fetchFeedback();
                                    setRetrying(false);
                                }}
                            >
                                Retry
                            </AlertDialogAction>
                            <AlertDialogCancel
                                onClick={() => {
                                    setShowRetryDialog(false);
                                    router.replace("/");
                                }}
                            >
                                Go Home
                            </AlertDialogCancel>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        )
    }

    return (
        <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--background))' }}>
            <div className="text-center space-y-4">
                <h2 className="text-2xl font-bold" style={{ color: 'hsl(var(--card-foreground))' }}>
                    Unable to Load Feedback
                </h2>
                <p className="text-gray-400">
                    There was an issue processing your interview feedback. Please try again.
                </p>
                <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    Retry
                </button>
            </div>
        </div>
    )
}