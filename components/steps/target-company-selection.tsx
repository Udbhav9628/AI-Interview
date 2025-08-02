"use client"

import type React from "react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

interface TargetCompanySelectionProps {
    targetCompany: string
    setUserData: React.Dispatch<
        React.SetStateAction<{
            technologies: string[]
            experienceLevel: string
            targetCompany: string,
            interviewFocus: string;
        }>
    >
}

export default function TargetCompanySelection({ targetCompany, setUserData }: TargetCompanySelectionProps) {
    const companyTypes = [
        {
            id: "faang",
            title: "FAANG / Big Tech",
            description: "Companies like Google, Amazon, Meta, Apple, Netflix, Microsoft, etc.",
        },
        {
            id: "mid-tier",
            title: "Mid-Tier Companies",
            description: "Established tech companies, often public or well-funded.",
        },
        {
            id: "startups",
            title: "Startups",
            description: "Early to growth-stage companies, fast-paced environments.",
        },
        {
            id: "service-based",
            title: "Service-Based / IT Services",
            description: "Consultancies and IT service providers.",
        },
    ]

    const handleCompanyChange = (value: string) => {
        setUserData((prev) => ({
            ...prev,
            targetCompany: value,
        }))
    }

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h2 className="text-2xl font-bold text-black">Target Company Type</h2>
                <p className="text-gray-600">
                    What type of companies are you primarily preparing for? This helps us tailor the interview style.
                </p>
            </div>

            <RadioGroup value={targetCompany} onValueChange={handleCompanyChange} className="space-y-3">
                {companyTypes.map((company) => (
                    <div
                        key={company.id}
                        className={`flex items-center space-x-3 border-2 rounded-lg p-4 transition-all ${targetCompany === company.id ? "border-black" : "border-gray-200 hover:border-gray-300"
                            }`}
                    >
                        <RadioGroupItem value={company.id} id={company.id} className="border-gray-400 text-black" />
                        <div className="grid gap-1">
                            <Label htmlFor={company.id} className="text-black font-medium leading-none">
                                {company.title}
                            </Label>
                            <p className="text-sm text-gray-500">{company.description}</p>
                        </div>
                    </div>
                ))}
            </RadioGroup>
        </div>
    )
}
