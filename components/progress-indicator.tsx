import { CheckCircle } from "lucide-react"

interface Step {
  id: string
  title: string
}

interface ProgressIndicatorProps {
  steps: Step[]
  currentStep: number
}

export default function ProgressIndicator({ steps, currentStep }: ProgressIndicatorProps) {
  return (
    <div className="relative">
      <div className="flex items-center justify-between w-full">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep
          const isActive = index === currentStep

          return (
            <div key={step.id} className="flex flex-col items-center relative z-10">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  isCompleted
                    ? "bg-black border-black text-white"
                    : isActive
                      ? "border-black bg-white text-black"
                      : "border-gray-300 bg-white text-gray-300"
                }`}
              >
                {isCompleted ? <CheckCircle className="w-6 h-6" /> : <span>{index + 1}</span>}
              </div>
              <span className={`mt-2 text-sm font-medium ${isCompleted || isActive ? "text-black" : "text-gray-400"}`}>
                {step.title}
              </span>
            </div>
          )
        })}
      </div>

      {/* Progress line */}
      <div className="absolute top-5 left-0 right-0 h-[2px] bg-gray-200 -z-0 transform -translate-y-1/2">
        <div
          className="h-full bg-black transition-all duration-300"
          style={{
            width: `${(currentStep / (steps.length - 1)) * 100}%`,
          }}
        />
      </div>
    </div>
  )
}
