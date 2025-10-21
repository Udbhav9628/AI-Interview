"use client"

import { useEffect, useState, useCallback } from "react"
import MonacoEditor from "@monaco-editor/react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button";

interface CodeInputModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (code: string) => void
  recordingStatus: string
  codeAttached: string | false
  onChange: (code: string) => void
  onCancel: () => void
}

export default function CodeInputModal({
  isOpen,
  onClose,
  onSubmit,
  recordingStatus,
  codeAttached,
  onChange,
  onCancel,
}: CodeInputModalProps) {
  // responsive state
  const [isMobile, setIsMobile] = useState<boolean>(typeof window !== "undefined" ? window.innerWidth < 640 : false)
  const [editorHeight, setEditorHeight] = useState<number>(() => {
    if (typeof window === "undefined") return 360
    const vh = window.innerHeight
    return window.innerWidth < 640 ? Math.max(220, Math.floor(vh * 0.45)) : Math.min(640, Math.floor(vh * 0.6))
  })

  const handleResize = useCallback(() => {
    const w = window.innerWidth
    const h = window.innerHeight
    const mobile = w < 640
    setIsMobile(mobile)
    // compute height: mobile -> smaller, desktop -> larger but capped
    const newHeight = mobile ? Math.max(200, Math.floor(h * 0.45)) : Math.min(640, Math.floor(h * 0.6))
    setEditorHeight(newHeight)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    handleResize()
    window.addEventListener("resize", handleResize)
    window.addEventListener("orientationchange", handleResize)
    return () => {
      window.removeEventListener("resize", handleResize)
      window.removeEventListener("orientationchange", handleResize)
    }
  }, [handleResize])

  const handleSubmit = () => {
    onSubmit((codeAttached as string) ?? "")
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full sm:max-w-2xl bg-gray-900 border-t border-gray-800 text-gray-100 rounded-lg shadow-md p-0 overflow-hidden">
        {/* Header: compact on mobile */}
        <DialogHeader className="px-4 pt-3 pb-2">
          <DialogTitle className="text-sm sm:text-base font-semibold tracking-wide text-gray-200">
            Add Code Snippet
          </DialogTitle>
        </DialogHeader>

        {/* Editor area: border-top separates header */}
        <div className="border-t border-gray-800">
          <MonacoEditor
            height={`${editorHeight}px`}
            defaultLanguage="javascript"
            theme="hc-black"
            value={typeof codeAttached === "string" ? codeAttached : ""}
            defaultValue={typeof codeAttached === "string" ? codeAttached : ""}
            onChange={(value) => onChange(value ?? "")}
            onMount={(editor) => editor.focus()}
            options={{
              fontSize: isMobile ? 13 : 14,
              minimap: { enabled: !isMobile },
              fontFamily: "Fira Mono, monospace",
              scrollBeyondLastLine: false,
              wordWrap: "on",
              scrollbar: { verticalScrollbarSize: isMobile ? 8 : 6, horizontalScrollbarSize: 6 },
              overviewRulerBorder: false,
              renderLineHighlight: "none",
              lineNumbersMinChars: 2,
              glyphMargin: false,
              folding: true,
              padding: { top: isMobile ? 6 : 8, bottom: isMobile ? 6 : 8 },
            }}
          />
        </div>

        {/* Footer: tight and responsive */}
        <DialogFooter className="border-t border-gray-800 p-3">
          <div className="w-full flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={onCancel}
              className="w-full sm:w-auto border-gray-700 text-gray-300 hover:bg-gray-800 rounded-md text-sm"
            >
              Cancel
            </Button>

            <Button
              disabled={codeAttached === false || (typeof codeAttached === "string" && codeAttached.length === 0)}
              onClick={handleSubmit}
              className="w-full sm:w-auto bg-gray-700 hover:bg-gray-600 rounded-md text-white text-sm"
            >
              {recordingStatus !== "idle" ? "Attach Code" : "Send Code"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
