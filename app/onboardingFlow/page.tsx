"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import GoogleSignUp from "@/components/steps/google-sign-up"
import TechnologySelection from "@/components/steps/technology-selection"
import ExperienceSelection from "@/components/steps/experience-selection"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import ProgressIndicator from "@/components/progress-indicator"
import SettingsReminder from "@/components/settings-reminder"

export default function OnboardingFlow() {
    const { data: session } = useSession()
    const router = useRouter()
    const [currentStep, setCurrentStep] = useState(0)
    const [userData, setUserData] = useState({
        technologies: [],
        experienceLevel: "",
    })

    const steps = [
        {
            id: "signup",
            title: "Sign Up",
            component: <GoogleSignUp />,
        },
        {
            id: "technology",
            title: "Technology",
            component: <TechnologySelection selectedTechnologies={userData.technologies} setUserData={setUserData} />,
        },
        {
            id: "experience",
            title: "Experience",
            component: <ExperienceSelection experienceLevel={userData.experienceLevel} setUserData={setUserData} />,
        },
    ]

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1)
        } else {
            // Handle form submission
            console.log("Onboarding complete:", userData)
            // Redirect to dashboard
            router.push("/voiceCall")
        }
    }

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1)
        }
    }

    const isLastStep = currentStep === steps.length - 1
    const isFirstStep = currentStep === 0
    const isSignedIn = !!session

    // Disable next button on first step if not signed in
    const isNextDisabled = isFirstStep && !isSignedIn

    return (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-white">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">AI Mock Interview</h1>
                    <p className="mt-2 text-lg text-gray-600">Set up your personalized interview experience</p>
                </div>

                <ProgressIndicator steps={steps} currentStep={currentStep} />

                <div className="p-6 mt-8 bg-white border border-gray-200 rounded-lg shadow-sm">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.3 }}
                            className="min-h-[350px]"
                        >
                            {steps[currentStep].component}
                        </motion.div>
                    </AnimatePresence>

                    <SettingsReminder />

                    <div className="flex justify-between mt-8">
                        <Button
                            variant="outline"
                            onClick={handleBack}
                            disabled={isFirstStep}
                            className="border-black text-black hover:bg-gray-100"
                        >
                            <ChevronLeft className="w-4 h-4 mr-2" />
                            Back
                        </Button>
                        <Button
                            onClick={handleNext}
                            // disabled={isNextDisabled}//Not Disable For Now
                            className="bg-black text-white hover:bg-gray-800 disabled:bg-gray-300"
                        >
                            {isLastStep ? (
                                <>
                                    Complete
                                    <Check className="w-4 h-4 ml-2" />
                                </>
                            ) : (
                                <>
                                    Next
                                    <ChevronRight className="w-4 h-4 ml-2" />
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
