import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function SettingsReminder() {
  return (
    <Alert className="mt-6 border-gray-200 bg-gray-50">
      <AlertCircle className="w-4 h-4 text-gray-600" />
      <AlertDescription className="text-sm text-gray-600">
        Don&apos;t worry! All selections can be modified later through the application&apos;s settings page.
      </AlertDescription>
    </Alert>
  )
}
