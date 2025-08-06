"use client"

import { Suspense, useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight, Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import TechnologySelection from "@/components/steps/technology-selection"
import ExperienceSelection from "@/components/steps/experience-selection"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import ProgressIndicator from "@/components/progress-indicator"
import SettingsReminder from "@/components/settings-reminder"
import TargetCompanySelection from "@/components/steps/target-company-selection"
import { useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/toast"
import InterviewFocusSelection from "@/components/steps/interview-focus-selection"

export default function OnboardingFlow() {
    const { data: session } = useSession()

    const router = useRouter()
    const { showToast } = useToast();
    const [currentStep, setCurrentStep] = useState(0)
    const searchParams = useSearchParams();
    const [isSaving, setIsSaving] = useState(false);

    const id = searchParams.get("id");
    const exp = searchParams.get("exp");
    const tech = searchParams.get("tech");
    const target = searchParams.get("target");
    const focus = searchParams.get("focus");

    const [userData, setUserData] = useState(() => ({
        technologies: tech ? tech.split(",") : [],
        experienceLevel: exp || "",
        targetCompany: target || "",
        interviewFocus: focus || ""
    }));

    const steps = [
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
        {
            id: "targetCompany",
            title: "Company",
            component: <TargetCompanySelection targetCompany={userData.targetCompany} setUserData={setUserData} />,
        },
        {
            id: "focus",
            title: "Interview Focus",
            component: <InterviewFocusSelection selectedFocus={userData.interviewFocus} setUserData={setUserData} />,
        },
    ]

    const handleNext = async () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1)
        } else {
            setIsSaving(true);
            const payload = {
                googleId: (session?.user as any)?.id,
                email: session?.user?.email,
                name: session?.user?.name,
                image: session?.user?.image,
                technology: userData.technologies,
                experienceLevel: userData.experienceLevel,
                targetCompany: userData.targetCompany,
                interviewFocus: userData.interviewFocus
            }

            try {
                const res = await fetch("/api/save-user", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                })
                if (!res.ok) {
                    showToast("Something went wrong! Try again.", "error")
                    setIsSaving(false);
                    return
                }
                router.push("/");
                showToast("You're all set! Start Practicing.", "success");
            } catch (_) {
                showToast("Something went wrong! Try again.", "error")
            } finally {
                setIsSaving(false);
            }
        }
    }

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1)
        }
    }

    const isLastStep = currentStep === steps.length - 1
    const isFirstStep = currentStep === 0
    const isSecondStep = currentStep === 1
    const isThirdStep = currentStep === 2
    const isFourthStep = currentStep === 3
    const isSignedIn = !!session

    const { technologies, experienceLevel, targetCompany, interviewFocus } = userData

    const isNextDisabled = useMemo(() => {
        return (
            (isFirstStep && !isSignedIn) ||
            (isSecondStep && technologies.length === 0) ||
            (isThirdStep && experienceLevel.length === 0) ||
            (isFourthStep && targetCompany.length === 0) ||
            (isLastStep && interviewFocus.length === 0)
        )
    }, [isFirstStep, isSignedIn, isSecondStep, technologies, experienceLevel, isThirdStep, isFourthStep, targetCompany, interviewFocus])

    return (
        <Suspense fallback={null}>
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
                                onClick={handleBack}
                                disabled={isFirstStep}
                                className="bg-black text-white hover:bg-gray-800 disabled:bg-gray-300"
                            >
                                <ChevronLeft className="w-4 h-4 mr-2" />
                                Back
                            </Button>
                            <Button
                                onClick={handleNext}
                                disabled={isNextDisabled || isSaving}
                                className="bg-black text-white hover:bg-gray-800 disabled:bg-gray-300"
                            >
                                {isLastStep ? (
                                    isSaving ? (
                                        <>
                                            <Loader2 className="w-12 h-4 mr-2 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            Complete
                                            <Check className="w-4 h-4 ml-2" />
                                        </>
                                    )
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
        </Suspense>
    )
}
