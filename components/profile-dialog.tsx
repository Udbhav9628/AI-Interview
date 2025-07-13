"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ProfileDialog({ session }: { session: any }) {
    const [open, setOpen] = useState(false);
    const [credits, setCredits] = useState(0);
    const [loading, setLoading] = useState(false);

    function getInitials(name: string) {
        return name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")
            .toUpperCase();
    }

    function handleAddCredits() {
        setOpen(false);
        setTimeout(() => {
            const section = document.getElementById("pricing");
            if (section) {
                section.scrollIntoView({ behavior: "smooth" });
            }
        }, 100);
    }

    const fetchBalance = async () => {
        if (!session?.user?.id) return;

        setLoading(true);
        try {
            const response = await fetch('/api/get-user-balance');
            if (response.ok) {
                const data = await response.json();
                setCredits(data.balance || 0);
            }
        } catch (error) {
            console.error('Error fetching balance:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open) {
            fetchBalance();
        }
    }, [open, session?.user?.id]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    className="h-10 w-10 rounded-full border border-border bg-background hover:shadow-sm transition flex items-center justify-center"
                    aria-label="Open profile menu"
                >
                    {getInitials(session.user?.name || "")}
                </button>
            </DialogTrigger>
            <DialogContent className="w-96 rounded-2xl shadow-xl border border-border p-6">
                <DialogTitle className="sr-only">Profile</DialogTitle>
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="relative h-20 w-20 rounded-full overflow-hidden bg-muted flex items-center justify-center text-2xl font-semibold text-primary">
                        {getInitials(session.user?.name || "")}
                    </div>
                    <div className="text-lg font-semibold">{session.user?.name}</div>
                    <div className="text-sm text-muted-foreground">{session.user?.email}</div>
                </div>
                <div className="mt-4 border-t border-border pt-4 flex flex-col items-center gap-1">
                    <div className="text-xl font-bold text-primary">
                        {loading ? "Loading..." : `$${credits.toFixed(2)}`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                        Balance • 1 session = <span className="text-primary font-medium">$0.20</span>
                    </div>
                    {credits <= 0.01 && !loading && (
                        <div className="mt-3 w-full text-center">
                            <p className="text-xs text-orange-500 font-medium">
                                Low balance! Please add credits to continue.
                            </p>
                            <Button className="w-full mt-2" variant="default" onClick={handleAddCredits}>
                                Add Credits
                            </Button>
                        </div>
                    )}
                </div>
                <div className="mt-6 flex flex-col gap-2">
                    <Link href="/profile" className="w-full">
                        <Button variant="ghost" className="w-full justify-start">
                            Your Profile
                        </Button>
                    </Link>
                    <form action="/api/auth/signout" method="POST" className="w-full">
                        <Button
                            type="submit"
                            variant="ghost"
                            className="w-full justify-start text-muted-foreground hover:text-foreground"
                        >
                            Logout
                        </Button>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}