"use client"

import type React from "react"
import { Check } from "lucide-react"

interface TechnologySelectionProps {
  selectedTechnologies: string[]
  setUserData: React.Dispatch<
    React.SetStateAction<{
      technologies: string[]
      experienceLevel: string
    }>
  >
}

export default function TechnologySelection({ selectedTechnologies, setUserData }: TechnologySelectionProps) {
  const technologies = [
    { id: "javascript", name: "JavaScript", icon: "JS" },
    { id: "python", name: "Python", icon: "PY" },
    { id: "react", name: "React.js", icon: "⚛️" },
    { id: "node", name: "Node.js", icon: "ND" },
    { id: "java", name: "Java", icon: "JV" },
    { id: "csharp", name: "C#", icon: "C#" },
    { id: "golang", name: "Go", icon: "GO" },
    { id: "typescript", name: "TypeScript", icon: "TS" },
    { id: "ruby", name: "Ruby", icon: "RB" },
    { id: "php", name: "PHP", icon: "PHP" },
    { id: "swift", name: "Swift", icon: "SW" },
    { id: "kotlin", name: "Kotlin", icon: "KT" },
  ]

  const toggleTechnology = (techId: string) => {
    setUserData((prev) => {
      const newTechnologies = prev.technologies.includes(techId)
        ? prev.technologies.filter((id) => id !== techId)
        : [...prev.technologies, techId]

      return {
        ...prev,
        technologies: newTechnologies,
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-black">Select Technologies</h2>
        <p className="text-gray-600">
          Choose the technologies or programming languages you want to be interviewed on. You can select multiple
          options.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {technologies.map((tech) => {
          const isSelected = selectedTechnologies.includes(tech.id)

          return (
            <button
              key={tech.id}
              onClick={() => toggleTechnology(tech.id)}
              className={`flex items-center p-3 border-2 rounded-lg transition-all ${
                isSelected ? "border-black bg-black text-white" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="flex items-center justify-center w-8 h-8 mr-3 text-sm font-bold bg-gray-100 rounded text-gray-800">
                {tech.icon}
              </div>
              <span className="text-sm font-medium">{tech.name}</span>
              {isSelected && <Check className="w-4 h-4 ml-auto" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
