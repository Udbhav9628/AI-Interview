"use client"

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useToast } from "./ui/toast";
import { useSession } from "next-auth/react";

interface AddAmountModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const PRESETS = [10, 25, 50, 100];
const MIN_AMOUNT = 10;
const MAX_AMOUNT = 500;

export default function AddAmountModal({ open, onOpenChange }: AddAmountModalProps) {
    const [amount, setAmount] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { showToast } = useToast();
    const { data: session } = useSession();

    useEffect(() => {
        if (!open) {
            // reset on close
            setAmount("");
            setError(null);
            setLoading(false);
        }
    }, [open]);

    const validate = (value: string) => {
        if (!value) return "";
        const num = Number(value);
        if (isNaN(num)) return "Enter a valid number";
        if (num < MIN_AMOUNT) return `Minimum amount is ₹${MIN_AMOUNT}`;
        if (num > MAX_AMOUNT) return `Maximum amount is ₹${MAX_AMOUNT}`;
        return "";
    };

    const onChange = (v: string) => {
        // allow only numbers and optional decimal point
        const sanitized = v.replace(/[^0-9.]/g, "");
        setAmount(sanitized);
        const err = validate(sanitized);
        setError(err || null);
    };

    const choosePreset = (v: number) => {
        setAmount(String(v));
        setError(null);
    };

    const handleAddFunds = async () => {
        if (!session) {
            showToast("Please login to add funds.", "info");
            return;
        }

        const num = Math.round(Number(amount));
        const validation = validate(String(num));
        if (validation) {
            setError(validation);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ amount: num }),
            });

            if (!res.ok) throw new Error("Failed to create order");

            const order = await res.json();

            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: order.amount,
                currency: order.currency,
                name: "TechInterviewAI",
                description: "Add funds to wallet",
                order_id: order.id,
                handler: () => {
                    showToast("Payment successful!", "success");
                    onOpenChange(false);
                },
                prefill: {
                    name: session?.user?.name || "Customer",
                    email: session?.user?.email || "customer@example.com",
                },
                theme: { color: "#6366f1" }, // tailwind primary-ish
            } as any;

            const rz = new (window as any).Razorpay(options);
            rz.open();
        } catch (e) {
            console.error(e);
            showToast("Something went wrong. Try again.", "error");
        } finally {
            setLoading(false);
        }
    };

    const isDisabled = loading || !amount || Boolean(error);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <div className="flex items-center justify-between gap-3">
                        <DialogTitle>Add Funds</DialogTitle>
                        <div className="text-xs text-muted-foreground">Min ₹{MIN_AMOUNT} • Max ₹{MAX_AMOUNT}</div>
                    </div>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        {PRESETS.map((p) => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => choosePreset(p)}
                                className="rounded-md border px-3 py-1 text-sm font-medium hover:bg-muted"
                                aria-label={`Add ₹${p}`}
                            >
                                ₹{p}
                            </button>
                        ))}
                    </div>

                    <label className="relative block">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-muted-foreground">₹</div>
                        <Input
                            type="number"
                            min={MIN_AMOUNT}
                            max={MAX_AMOUNT}
                            placeholder={`Enter amount (₹${MIN_AMOUNT} - ₹${MAX_AMOUNT})`}
                            value={amount}
                            onChange={(e) => onChange(e.target.value)}
                            className="pl-8"
                            aria-invalid={Boolean(error)}
                        />
                    </label>

                    {/*
            Reserve a fixed-height area for validation messages to prevent layout shift.
            When there's no error we keep an invisible element with same height.
            Use aria-live so screen readers announce the error when it appears.
          */}
                    <div className="min-h-[1.25rem] text-sm">
                        {error ? (
                            <div role="alert" aria-live="assertive" className="text-destructive">
                                {error}
                            </div>
                        ) : (
                            // keep the space (invisible) to avoid layout shift
                            <div className="invisible">placeholder</div>
                        )}
                    </div>
                </div>

                <DialogFooter className="pt-4">
                    <div className="w-full">
                        <Button
                            className="w-full flex items-center justify-center"
                            onClick={handleAddFunds}
                            disabled={isDisabled}
                        >
                            {loading && <Loader2 className="animate-spin h-5 w-5 mr-2" />}
                            {/* Keep button text width stable by using an inline-block with min-width */}
                            <span className="inline-block min-w-[8ch] text-center">
                                {loading ? "Processing..." : `Add ₹${amount || ""}`}
                            </span>
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
