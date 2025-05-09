"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

interface CodeInputModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (code: string) => void
}

export default function CodeInputModal({ isOpen, onClose, onSubmit }: CodeInputModalProps) {
  const [code, setCode] = useState("")

  const handleSubmit = () => {
    if (code.trim()) {
      onSubmit(code)
      setCode("")
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-gray-800 border-gray-700 text-gray-100">
        <DialogHeader>
          <DialogTitle>Add Code Snippet</DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="// Write your code here..."
            className="min-h-[300px] font-mono bg-gray-900 border-gray-700 focus-visible:ring-gray-500"
          />
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose} className="border-gray-600">
            Cancel
          </Button>
          <Button onClick={handleSubmit} className="bg-gray-700 hover:bg-gray-600">
            Add Code
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
