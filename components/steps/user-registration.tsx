"use client"

import type React from "react"

import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

interface UserRegistrationProps {
  userData: {
    name: string
    email: string
    technologies: string[]
    experienceLevel: string
  }
  setUserData: React.Dispatch<
    React.SetStateAction<{
      name: string
      email: string
      technologies: string[]
      experienceLevel: string
    }>
  >
}

export default function UserRegistration({ userData, setUserData }: UserRegistrationProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-black">Get Started</h2>
        <p className="text-gray-600">We need some basic information to personalize your mock interview experience.</p>
        <p className="text-sm text-gray-500 italic">
          Your data, including interview responses, will be used to tailor the AI&apos;s questions and provide a more
          relevant interview experience.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            placeholder="Enter your full name"
            value={userData.name}
            onChange={(e) => setUserData({ ...userData, name: e.target.value })}
            className="border-gray-300 focus:border-black focus:ring-black"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={userData.email}
            onChange={(e) => setUserData({ ...userData, email: e.target.value })}
            className="border-gray-300 focus:border-black focus:ring-black"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="goals">Interview Goals (Optional)</Label>
          <Textarea
            id="goals"
            placeholder="What are you hoping to achieve with these mock interviews?"
            className="border-gray-300 focus:border-black focus:ring-black min-h-[100px]"
          />
        </div>
      </div>
    </div>
  )
}
