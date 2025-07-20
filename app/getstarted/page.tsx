"use client"

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import GoogleSignUp from "@/components/steps/google-sign-up";
import { useToast } from "@/components/ui/toast";

export default function GetStarted() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const { showToast } = useToast();

    useEffect(() => {
        if (status === "authenticated" && session?.user?.email) {
            fetch(`/api/check-user?googleId=${(session.user as any).id}`)
                .then(res => res.json())
                .then(data => {
                    if (data.exists) {
                        router.replace("/");
                        showToast("You're all set! Start Practicing.", "success");
                    } else {
                        router.replace("/preferences");
                        showToast("Ready to begin your journey! Complete onboarding to tailor your interviews.", "success");
                    }
                })
        }
    }, [status, session, router]);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-white">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">AI Mock Interview</h1>
                    <p className="mt-2 text-lg text-gray-600">Set up your personalized interview experience</p>
                </div>
                <div className="p-6 mt-8 bg-white border border-gray-200 rounded-lg shadow-sm">
                    <GoogleSignUp />
                </div>
            </div>
        </div>
    );
}