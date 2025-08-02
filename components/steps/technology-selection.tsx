"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { Check, Search } from "lucide-react"
import { Input } from "@/components/ui/input"

interface Technology {
  id: string
  name: string
  category: string
  icon?: string
}

interface TechnologySelectionProps {
  selectedTechnologies: string[]
  setUserData: React.Dispatch<
    React.SetStateAction<{
      technologies: string[]
      experienceLevel: string
      targetCompany: string,
      interviewFocus: string;
    }>
  >
}

const allTechnologies: Technology[] = [
  // Programming Languages
  { id: "c", name: "C", category: "Programming Languages", icon: "C" },
  { id: "cpp", name: "C++", category: "Programming Languages", icon: "C++" },
  { id: "csharp", name: "C# (.NET)", category: "Programming Languages", icon: "C#" },
  { id: "go", name: "Go (Golang)", category: "Programming Languages", icon: "GO" },
  { id: "java", name: "Java", category: "Programming Languages", icon: "JV" },
  { id: "javascript", name: "JavaScript", category: "Programming Languages", icon: "JS" },
  { id: "kotlin", name: "Kotlin", category: "Programming Languages", icon: "KT" },
  { id: "php", name: "PHP", category: "Programming Languages", icon: "PHP" },
  { id: "python", name: "Python", category: "Programming Languages", icon: "PY" },
  { id: "ruby", name: "Ruby", category: "Programming Languages", icon: "RB" },
  { id: "rust", name: "Rust", category: "Programming Languages", icon: "RS" },
  { id: "scala", name: "Scala", category: "Programming Languages", icon: "SC" },
  { id: "swift", name: "Swift", category: "Programming Languages", icon: "SW" },
  { id: "typescript", name: "TypeScript", category: "Programming Languages", icon: "TS" },
  // Front-End Frameworks & Libraries
  { id: "angular", name: "Angular", category: "Front-End Frameworks & Libraries", icon: "NG" },
  { id: "react", name: "React.js", category: "Front-End Frameworks & Libraries", icon: "⚛️" },
  { id: "react-native", name: "React Native", category: "Front-End Frameworks & Libraries", icon: "RN" },
  { id: "svelte", name: "Svelte", category: "Front-End Frameworks & Libraries", icon: "SV" },
  { id: "vue", name: "Vue.js", category: "Front-End Frameworks & Libraries", icon: "VU" },
  // Back-End Frameworks
  { id: "django", name: "Django", category: "Back-End Frameworks", icon: "DJ" },
  { id: "flask", name: "Flask", category: "Back-End Frameworks", icon: "FL" },
  { id: "laravel", name: "Laravel", category: "Back-End Frameworks", icon: "LR" },
  { id: "node", name: "Node.js", category: "Back-End Frameworks", icon: "ND" },
  { id: "ror", name: "Ruby on Rails", category: "Back-End Frameworks", icon: "ROR" },
  { id: "spring", name: "Spring", category: "Back-End Frameworks", icon: "SP" },
  { id: "springboot", name: "Spring Boot", category: "Back-End Frameworks", icon: "SB" },
  // Databases & Data Stores
  { id: "cassandra", name: "Cassandra", category: "Databases & Data Stores", icon: "CS" },
  { id: "couchbase", name: "Couchbase", category: "Databases & Data Stores", icon: "CB" },
  { id: "dynamodb", name: "DynamoDB", category: "Databases & Data Stores", icon: "DD" },
  { id: "mongodb", name: "MongoDB", category: "Databases & Data Stores", icon: "MG" },
  { id: "mysql", name: "MySQL", category: "Databases & Data Stores", icon: "SQL" },
  { id: "oracle", name: "Oracle", category: "Databases & Data Stores", icon: "OR" },
  { id: "postgresql", name: "PostgreSQL", category: "Databases & Data Stores", icon: "PG" },
  { id: "redis", name: "Redis", category: "Databases & Data Stores", icon: "RD" },
  { id: "sqlserver", name: "SQL Server", category: "Databases & Data Stores", icon: "SS" },
]

export default function TechnologySelection({ selectedTechnologies, setUserData }: TechnologySelectionProps) {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredTechnologies = useMemo(() => {
    if (!searchTerm) return allTechnologies
    return allTechnologies.filter((tech) => tech.name.toLowerCase().includes(searchTerm.toLowerCase()))
  }, [searchTerm])

  const categorizedTechnologies = useMemo(() => {
    return filteredTechnologies.reduce(
      (acc, tech) => {
        if (!acc[tech.category]) {
          acc[tech.category] = []
        }
        acc[tech.category].push(tech)
        return acc
      },
      {} as Record<string, Technology[]>,
    )
  }, [filteredTechnologies])

  const toggleTechnology = (techId: string) => {
    setUserData((prev) => {
      const newTechnologies = prev.technologies.includes(techId)
        ? prev.technologies.filter((id) => id !== techId)
        : prev.technologies.length === 3 ? [...prev.technologies.slice(0, 2), techId] : [...prev.technologies, techId]
      return { ...prev, technologies: newTechnologies }
    })
    setSearchTerm("")
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-black">Select Technologies</h2>
        <p className="text-gray-600">
          Select up to 3 technologies or programming languages you'd like to be interviewed on. This helps us curate a focused and relevant interview experience.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute w-4 h-4 text-gray-400 left-3 top-1/2 -translate-y-1/2" />
        <Input
          type="text"
          placeholder="Search technologies..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-white pl-10 border-gray-300 text-black placeholder-gray-400 focus:border-black focus:ring-2 focus:ring-black"
        />
      </div>

      {Object.entries(categorizedTechnologies).map(([category, technologies]) => (
        <div key={category}>
          <h3 className="mb-3 text-lg font-medium text-black">{category}</h3>
          {technologies.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {technologies.map((tech) => {
                const isSelected = selectedTechnologies.includes(tech.id)
                return (
                  <button
                    key={tech.id}
                    onClick={() => toggleTechnology(tech.id)}
                    className={`flex items-center p-3 border-2 rounded-lg transition-all text-left
                ${isSelected
                        ? "border-black bg-black text-white shadow"
                        : "border-gray-300 bg-white text-black hover:border-black hover:bg-gray-50"}
              `}
                  >
                    {tech.icon && (
                      <div
                        className={`flex items-center justify-center w-8 h-8 mr-3 text-xs font-bold rounded
                    ${isSelected
                            ? "bg-white text-black border border-black"
                            : "bg-gray-100 text-gray-800 border border-gray-200"}
                  `}
                      >
                        {tech.icon}
                      </div>
                    )}
                    <span className="flex-1 text-sm font-medium">{tech.name}</span>
                    {isSelected && <Check className="w-4 h-4 ml-2 text-white" />}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No technologies match your search in this category.</p>
          )}
        </div>
      ))}
      {filteredTechnologies.length === 0 && searchTerm && (
        <p className="text-sm text-center text-gray-500">No technologies found for &quot;{searchTerm}&quot;.</p>
      )}
    </div>
  )
}
