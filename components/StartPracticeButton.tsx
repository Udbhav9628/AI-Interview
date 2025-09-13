"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export default function StartPracticeButton({ variant = "default" }: { variant?: "default" | "secondary" }) {
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { showToast } = useToast();

    const handleClick = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/get-user-balance");
            const data = await res.json();
            if (res.ok && data.balance >= 0.20) {
                router.push("/voiceCall");
                setLoading(false);
            } else {
                showToast("Low balance! Please add credits to continue.", "info");
                router.push("/#pricing");
                setLoading(false);
            }
        } catch (e) {
            showToast("Failed to check balance. Please try again.", "error");
            setLoading(false);
        }
    };

    return (
        <Button
            size="lg"
            variant={variant}
            className="gap-1 w-full sm:w-[180px] justify-center items-center"
            onClick={handleClick}
            disabled={loading}
        >
            {loading ? (
                <>
                    <Loader2 className="animate-spin h-5 w-5" />
                </>
            ) : (
                <>
                    Start Practicing <ArrowRight className="h-4 w-4 mt-0.5" />
                </>
            )}
        </Button>
    );
}