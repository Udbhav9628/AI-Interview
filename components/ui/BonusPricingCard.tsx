"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function BonusPricingCard() {
    const accent = "from-amber-400 to-orange-500";

    return (
        <Card
            className="relative overflow-hidden border-0 transition-transform duration-200 hover:shadow-xl"
        >
            {/* Dual gradient blobs for extra visual interest */}
            <div className={`absolute -top-8 -left-10 h-36 w-72 rounded-full bg-gradient-to-br ${accent} opacity-25 blur-2xl pointer-events-none`} />

            <CardHeader className="p-6 pt-8">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <CardTitle className="text-lg font-semibold tracking-tight">
                            Welcome Pack
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">New user bonus</p>
                    </div>

                    <div className="flex flex-col items-end">
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-extrabold leading-none">$0.3</span>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-6 pt-0">
                <div className="mb-6 flex flex-col gap-3">
                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="flex items-center gap-3">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${accent} text-white font-semibold text-sm`}>
                                FREE
                            </div>
                        </div>

                        <Button
                            size="sm"
                            variant="default"
                            className="min-w-[140px] bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white border-0"
                            asChild
                        >
                            <Link href="/getstarted">Claim $0.3</Link>
                        </Button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div>Balance never expires</div>
                        <div className="flex items-center gap-2">
                            <div className="rounded px-2 py-1 text-[11px] bg-muted-foreground/5">Instant</div>
                            <div className="rounded px-2 py-1 text-[11px] bg-gradient-to-r from-amber-400 to-orange-500 text-white">Bonus</div>
                        </div>
                    </div>
                </div>

                <div className="mt-4 text-xs text-muted-foreground">Tip: Automatically credited to your wallet when you sign up. Start practicing right away!</div>
            </CardContent>
        </Card>
    );
}