"use client"

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import GoogleSignUp from "@/components/steps/google-sign-up";

export default function GetStarted() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === "authenticated" && session?.user?.email) {
            // Check if user exists in your DB
            fetch(`/api/check-user?googleId=${(session.user as any).id}`)
                .then(res => res.json())
                .then(data => {
                    if (data.exists) {
                        router.replace("/");
                    } else {
                        router.replace("/onboardingFlow");
                    }
                });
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