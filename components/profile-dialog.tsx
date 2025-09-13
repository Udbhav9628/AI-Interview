"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { useToast } from "./ui/toast";

export default function ProfileDialog({ session }: { session: any }) {
    const { showToast } = useToast();
    const router = useRouter();

    const [open, setOpen] = useState(false);
    const [credits, setCredits] = useState(0);
    const [loading, setLoading] = useState(false);
    const [logoutLoading, setLogoutLoading] = useState(false);
    const [preferencesLoading, setPreferencesLoading] = useState(false);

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
        router.push("/#pricing");
    }

    const handlePreferences = async () => {
        setPreferencesLoading(true);
        try {
            const res = await fetch(`/api/save-user?googleId=${session?.user?.id}`);
            const data = await res.json();
            if (data) {
                const params = new URLSearchParams({
                    id: data.googleId || session?.user?.id || "",
                    tech: Array.isArray(data.technology) ? data.technology.join(",") : (data.technology || ""),
                    exp: data.experienceLevel || "",
                    target: data.targetCompany || "",
                    focus: data.interviewFocus || ""
                }).toString();
                router.push(`/preferences?${params}`);
            } else {
                showToast("Could not fetch user preferences.", "error");
            }
        } catch (error) {
            showToast("Something went wrong! Try again.", "error");
        } finally {
            setPreferencesLoading(false);
        }
    };

    const handleLogout = async () => {
        // setLogoutLoading(true);
        // setOpen(false); // Hide dialog immediately

        // try {
        //     await signOut({ redirect: false });
        //     showToast("Logged out successfully", "success");
        //     router.push("/");
        // } catch (error) {
        //     showToast("Error logging out", "error");
        //     setLogoutLoading(false); // Reset loading state on error
        // }
        router.push("/feedback")
    };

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
            showToast("Couldn't fetch balance. Try again.", "error");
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
                    className="h-10 w-10 rounded-full border border-border bg-background hover:shadow-sm transition flex items-center justify-center text-sm font-medium hover:text-primary overflow-hidden"
                    aria-label="Open profile menu"
                >
                    {session.user?.image ? (
                        <img
                            src={session.user.image}
                            alt={session.user?.name || "User"}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        getInitials(session.user?.name || "")
                    )}
                </button>
            </DialogTrigger>
            <DialogContent className="w-96 rounded-2xl shadow-sm border border-border p-6 bg-background/95 backdrop-blur-sm">
                <DialogTitle className="sr-only">Profile</DialogTitle>
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="relative h-20 w-20 rounded-full overflow-hidden bg-muted flex items-center justify-center text-2xl font-semibold text-primary">
                        {session.user?.image ? (
                            <img
                                src={session.user.image}
                                alt={session.user?.name || "User"}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            getInitials(session.user?.name || "")
                        )}
                    </div>
                    <div className="text-lg font-semibold">{session.user?.name}</div>
                    <div className="text-sm text-muted-foreground">{session.user?.email}</div>
                </div>
                <div className="mt-4 border-t border-border pt-4 flex flex-col items-center gap-1">
                    <div className="text-xl font-bold text-primary min-h-[2rem] flex items-center justify-center">
                        {loading ? (
                            <div className="h-6 w-16 bg-muted rounded animate-pulse"></div>
                        ) : (
                            `$${credits.toFixed(2)}`
                        )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                        Balance • 1 session = <span className="text-primary font-medium">$0.20</span>
                    </div>
                    {credits <= 0.01 && !loading && (
                        <div className="mt-3 w-full text-center">
                            <p className="text-xs text-red-500 font-medium">
                                Low balance! Please add credits to continue.
                            </p>
                            <Button className="w-full mt-2" variant="default" onClick={handleAddCredits}>
                                Add Credits
                            </Button>
                        </div>
                    )}
                </div>
                <div className="mt-6 flex flex-col gap-2">
                    <Button onClick={handlePreferences} variant="ghost" className="w-full justify-start" disabled={preferencesLoading}>
                        {preferencesLoading ? (
                            <><Loader2 className="h-4 w-4 animate-spin mr-2" />Loading...</>
                        ) : (
                            "Your Preferences"
                        )}
                    </Button>
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-muted-foreground hover:text-foreground"
                        onClick={handleLogout}
                        disabled={logoutLoading}
                    >
                        {logoutLoading ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                Logging out...
                            </>
                        ) : (
                            "Logout"
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}