import { Code } from 'lucide-react'
import Link from 'next/link'
import React from 'react'

function Footer() {
    return (
        <footer className="border-t py-6 md:py-0">
            <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
                <div className="flex items-center gap-2 font-bold">
                    <Code className="h-5 w-5 text-primary" />
                    <span>TechInterviewAI</span>
                </div>
                <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                    © 2025 TechInterviewAI. All rights reserved.
                </p>
                <div className="flex gap-4">
                    <Link
                        href="/about"
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        About
                    </Link>
                    <Link
                        href="/terms"
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        Terms
                    </Link>
                    <Link
                        href="/privacy-policy"
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        Privacy
                    </Link>
                    <Link
                        href="/contact"
                        className="text-sm text-muted-foreground hover:text-foreground"
                    >
                        Contact
                    </Link>
                </div>
            </div>
        </footer>
    )
}

export default Footer