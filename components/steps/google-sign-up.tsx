"use client"

import { useState, useEffect } from "react"
import { signIn, useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Check, Lock, UserCheck, Loader2 } from "lucide-react"

export default function GoogleSignUp() {
  const { data: session, status } = useSession()
  const [isLoading, setIsLoading] = useState(false)
  const [isCheckingUser, setIsCheckingUser] = useState(false)

  useEffect(() => {
    if (status === "authenticated" && session?.user?.email) {
      setIsCheckingUser(true);
      fetch(`/api/check-user?googleId=${(session.user as any).id}`)
        .then(res => res.json())
        .then(data => {
          // The parent component will handle the redirect
        })
        .catch(error => {
          setIsCheckingUser(false);
        });
    }
  }, [status, session]);

  const handleGoogleSignIn = async () => {
    setIsLoading(true)
    await signIn("google", { callbackUrl: window.location.href })
  }

  const renderButtonContent = () => {
    // Show loading spinner while session is loading
    if (status === "loading") {
      return (
        <>
          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          Initializing...
        </>
      );
    }

    // Show loading spinner while checking user status
    if (isCheckingUser) {
      return (
        <>
          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          Checking your profile...
        </>
      );
    }

    // Show signed in state
    if (session) {
      return (
        <>
          <Check className="w-5 h-5 mr-2" />
          Signed in as {session.user?.name || session.user?.email}
        </>
      );
    }

    // Show default sign up button
    if (isLoading) {
      return (
        <>
          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          Continuing...
        </>
      );
    }

    return (
      <>
        <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
          <path d="M1 1h22v22H1z" fill="none" />
        </svg>
        Continue with Google
      </>
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-black">Continue with Google</h2>
        <p className="text-gray-600">Create your account to get started with personalized AI mock interviews.</p>
      </div>

      <div className="space-y-6">
        <div className="p-6 border border-gray-200 rounded-lg bg-gray-50">
          <h3 className="mb-3 text-lg font-medium">Why sign up?</h3>
          <ul className="space-y-3">
            <li className="flex items-start">
              <div className="flex-shrink-0 w-5 h-5 mt-1 mr-3">
                <UserCheck className="w-5 h-5 text-black" />
              </div>
              <p className="text-sm text-gray-600">
                <strong>Personalized interviews</strong> - We use your data to tailor questions to your experience level
              </p>
            </li>
            <li className="flex items-start">
              <div className="flex-shrink-0 w-5 h-5 mt-1 mr-3">
                <Check className="w-5 h-5 text-black" />
              </div>
              <p className="text-sm text-gray-600">
                <strong>Track your progress</strong> - Save your interview history and see how you improve over time
              </p>
            </li>
            <li className="flex items-start">
              <div className="flex-shrink-0 w-5 h-5 mt-1 mr-3">
                <Lock className="w-5 h-5 text-black" />
              </div>
              <p className="text-sm text-gray-600">
                <strong>Secure and private</strong> - Your data is only used to improve your interview experience
              </p>
            </li>
          </ul>
        </div>

        <Button
          onClick={handleGoogleSignIn}
          disabled={isLoading || status === "loading" || isCheckingUser || !!session}
          className="w-full py-6 bg-black text-white hover:bg-gray-800 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {renderButtonContent()}
        </Button>
      </div>
    </div>
  )
}
