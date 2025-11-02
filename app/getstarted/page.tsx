"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import GoogleSignUp from "@/components/steps/google-sign-up";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";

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
                        router.push("/preferences");
                        showToast("Ready to begin your journey! Complete onboarding to tailor your interviews.", "success");
                    }
                });
        }
    }, [status, session, router]);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-white">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">
                        TechInterviewAI
                    </h1>
                    <p className="mt-2 text-lg text-gray-600">
                        Begin your personalized interview experience
                    </p>
                </div>

                <div className="p-6 mt-8 bg-white border border-gray-200 rounded-lg shadow-sm">
                    <GoogleSignUp />

                    {/* Terms & Policy notice */}
                    <p className="mt-6 text-sm text-center text-gray-500">
                        By continuing, you agree to our{" "}
                        <Link
                            href="/terms"
                            className="font-medium text-blue-600 hover:text-blue-700 underline underline-offset-2"
                        >
                            Terms
                        </Link>{" "}
                        and{" "}
                        <Link
                            href="/privacy-policy"
                            className="font-medium text-blue-600 hover:text-blue-700 underline underline-offset-2"
                        >
                            Privacy Policy
                        </Link>.
                    </p>
                </div>
            </div>
        </div>
    );
}
