"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Info, Mic, Wifi, Headphones, ShieldCheck, ListChecks, MessageSquare, Coins } from "lucide-react"
import { useRouter } from "next/navigation"

interface InterviewInstructionsModalProps {
    open: boolean
    onConsent: () => void
}

export default function InterviewInstructionsModal({ open, onConsent }: InterviewInstructionsModalProps) {
    const router = useRouter()
    const handleExit = () => router.replace("/")

    return (
        <Dialog open={open}>
            <DialogContent
                className="max-w-md bg-gray-900 border border-gray-800 text-gray-100"
                onEscapeKeyDown={(e) => e.preventDefault()}
                onPointerDownOutside={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <div className="flex items-center gap-3 mb-2">
                        <Info size={28} className="text-blue-400" />
                        <DialogTitle className="text-xl font-bold">Interview Instructions</DialogTitle>
                    </div>
                </DialogHeader>

                <ul className="list-disc pl-6 space-y-3 text-sm leading-relaxed">
                    <li className="flex gap-2">
                        <Mic className="w-4 h-4 text-blue-300 mt-0.5" />
                        Allow microphone access when asked.
                    </li>
                    <li className="flex gap-2">
                        <Coins className="w-4 h-4 text-blue-300 mt-0.5" />
                        $0.2 credits will be deducted when you start.
                    </li>
                    <li className="flex gap-2">
                        <ListChecks className="w-4 h-4 text-blue-300 mt-0.5" />
                        Each interview session contains 10 questions.
                    </li>
                    <li className="flex gap-2">
                        <Wifi className="w-4 h-4 text-blue-300 mt-0.5" />
                        Keep your internet stable during the interview.
                    </li>
                    <li className="flex gap-2">
                        <Headphones className="w-4 h-4 text-blue-300 mt-0.5" />
                        Use a mic or earphones with mic for clear replies.
                    </li>
                    <li className="flex gap-2">
                        <MessageSquare className="w-4 h-4 text-blue-300 mt-0.5" />
                        Feedback shown only after interview completion.
                    </li>
                    <li className="flex gap-2">
                        <ShieldCheck className="w-4 h-4 text-blue-300 mt-0.5" />
                        Don’t refresh or close the tab once the interview begins.
                    </li>
                </ul>

                <DialogFooter className="pt-6 flex flex-col gap-2">
                    <Button className="w-full text-lg font-semibold" onClick={onConsent} autoFocus>
                        Start Interview
                    </Button>
                    <Button variant="outline" className="w-full" onClick={handleExit}>
                        Exit
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
