import React from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

const FOCUS_OPTIONS = [
    {
        value: "coding",
        label: "Coding / DSA",
        description: "Live coding problems (arrays, trees, graphs, dynamic programming, etc.)"
    },
    {
        value: "system-design",
        label: "System Design",
        description: "Designing large-scale, distributed systems (e.g. chat app, URL shortener)"
    },
    {
        value: "ood",
        label: "Object-Oriented Design",
        description: "Designing classes, modules, interfaces (e.g. ride-sharing, deck of cards)"
    },
    {
        value: "cs-fundamentals",
        label: "CS Fundamentals",
        description: "OS, networking, databases, language internals"
    },
    {
        value: "domain-specific",
        label: "Domain-Specific",
        description: "Front-End, Back-End, DevOps, or SRE deep-dives"
    },
    {
        value: "mixed",
        label: "Mixed / Hybrid",
        description: "A blend (e.g. coding + system design + theory)"
    }
];

interface InterviewFocusSelectionProps {
    selectedFocus: string;
    setUserData: React.Dispatch<React.SetStateAction<any>>;
}

export default function InterviewFocusSelection({ selectedFocus, setUserData }: InterviewFocusSelectionProps) {
    const handleFocusChange = (value: string) => {
        setUserData((prev: any) => ({ ...prev, interviewFocus: value }));
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h2 className="text-2xl font-bold text-black">Interview Focus</h2>
                <p className="text-gray-600">
                    What type of interview do you want to practice?
                </p>
            </div>

            <RadioGroup value={selectedFocus} onValueChange={handleFocusChange} className="space-y-3">
                {FOCUS_OPTIONS.map((opt) => (
                    <div
                        key={opt.value}
                        className={`flex items-center space-x-3 border-2 rounded-lg p-4 transition-all ${selectedFocus === opt.value ? "border-black" : "border-gray-200 hover:border-gray-300"
                            }`}
                    >
                        <RadioGroupItem value={opt.value} id={opt.value} className="border-gray-400 text-black" />
                        <div className="grid gap-1">
                            <Label htmlFor={opt.value} className="text-black font-medium leading-none">
                                {opt.label}
                            </Label>
                            <p className="text-sm text-gray-500">{opt.description}</p>
                        </div>
                    </div>
                ))}
            </RadioGroup>
        </div>
    );
} 