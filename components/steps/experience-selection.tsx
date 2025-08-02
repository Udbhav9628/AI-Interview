"use client"

import type React from "react"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

interface ExperienceSelectionProps {
  experienceLevel: string
  setUserData: React.Dispatch<
    React.SetStateAction<{
      technologies: string[]
      experienceLevel: string
      targetCompany: string,
      interviewFocus: string;
    }>
  >
}

export default function ExperienceSelection({ experienceLevel, setUserData }: ExperienceSelectionProps) {
  const experienceLevels = [
    {
      id: "fresher",
      title: "Fresher",
      description: "0-1 years of experience, new to the industry",
    },
    {
      id: "junior",
      title: "Junior",
      description: "1-3 years of experience, comfortable with basics",
    },
    {
      id: "mid",
      title: "Mid-Level",
      description: "3-5 years of experience, solid understanding",
    },
    {
      id: "senior",
      title: "Senior",
      description: "5+ years of experience, deep expertise",
    },
  ]

  const handleExperienceChange = (value: string) => {
    setUserData((prev) => ({
      ...prev,
      experienceLevel: value,
    }))
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-black">Experience Level</h2>
        <p className="text-gray-600">
          Select your experience level to help us tailor the interview questions to your skill level.
        </p>
      </div>

      <RadioGroup value={experienceLevel} onValueChange={handleExperienceChange} className="space-y-3">
        {experienceLevels.map((level) => (
          <div
            key={level.id}
            className={`flex items-center space-x-3 border-2 rounded-lg p-4 transition-all ${experienceLevel === level.id ? "border-black" : "border-gray-200 hover:border-gray-300"
              }`}
          >
            <RadioGroupItem value={level.id} id={level.id} className="border-gray-400 text-black" />
            <div className="grid gap-1">
              <Label htmlFor={level.id} className="text-black font-medium leading-none">
                {level.title}
              </Label>
              <p className="text-sm text-gray-500">{level.description}</p>
            </div>
          </div>
        ))}
      </RadioGroup>
    </div>
  )
}
