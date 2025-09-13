"use client"

import MonacoEditor from "@monaco-editor/react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button";

interface CodeInputModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (code: string) => void
  recordingStatus: string,
  codeAttached: string | false,
  onChange: (code: string) => void
  onCancel: () => void
}

export default function CodeInputModal({ isOpen, onClose, onSubmit, recordingStatus, codeAttached, onChange, onCancel }: CodeInputModalProps) {
  const handleSubmit = () => {
    onSubmit(codeAttached)
  }

  console.log("Code attached ==", codeAttached)

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-gray-800 border-gray-700 text-gray-100">
        <DialogHeader>
          <DialogTitle>Add Code Snippet</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-6">
          <div className="rounded-lg overflow-hidden border border-gray-700 shadow-sm p-2 bg-black">
            <MonacoEditor
              height="300px"
              defaultLanguage="javascript"
              theme="hc-black"
              value={codeAttached}
              defaultValue={codeAttached}
              onChange={(value) => onChange(value ?? "")}
              onMount={(editor) => editor.focus()}
              options={{
                fontSize: 14,
                minimap: { enabled: true },
                fontFamily: "Fira Mono, monospace",
                scrollBeyondLastLine: false,
                wordWrap: "on",
                scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
                overviewRulerBorder: false,
                renderLineHighlight: "none",
                lineNumbersMinChars: 3,
              }}
            />
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onCancel} className="border-gray-600">
            Cancel
          </Button>
          <Button disabled={codeAttached === false || codeAttached?.length === 0 ? true : false} onClick={handleSubmit} className="bg-gray-700 hover:bg-gray-600">
            {recordingStatus !== "idle" ? "Attach Code" : "Send Code"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
