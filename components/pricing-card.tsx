"use client"
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useSession } from "next-auth/react";
import { useToast } from "./ui/toast"
import { Loader2 } from "lucide-react";

export interface PricingCardProps {
  cardKey: number;
  title: string;
  price: string;
  description?: string;
  features?: string[];
  buttonText?: string;
  buttonVariant?: "default" | "outline";
  highlighted?: boolean;
}

export default function PricingCard({
  cardKey,
  title,
  price,
  description = "",
  buttonText = "Add to Wallet",
  buttonVariant = "outline",
  highlighted = false,
}: PricingCardProps) {
  const accent = (() => {
    const idx = typeof cardKey === "number" ? cardKey : (String(cardKey || "0").charCodeAt(0) % 3);
    return ["from-emerald-400 to-teal-500", "from-amber-400 to-orange-500", "from-primary to-purple-600",][idx % 3];
  })();

  const numericAmount = Number(price.replace(/[^0-9\.\-]/g, "")) || 0;

  const router = useRouter();
  const { showToast } = useToast();

  const { data: session } = useSession();
  const [loader, setLoader] = useState(false);

  const handlePayment = async (amount: number) => {
    try {
      if (!session) {
        router.push("/getstarted");
        return
      };
      setLoader(true);
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });
      const order = await res.json();

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Dev AI Interview',
        description: '',
        order_id: order.id,
        handler: () => {
          showToast("Payment successful!", "success");
        },
        prefill: {
          name: session?.user?.name || 'Customer Name',
          email: session?.user?.email || 'customer@example.com',
        },
        theme: { color: '#3399cc' },
      };

      const rz = new (window as any).Razorpay(options);
      rz.open();
    } catch (error) {
      showToast("Something went wrong, Try again", "error");
    } finally {
      setLoader(false)
    }
  };

  // const PushToPractice = async () => {
  //   setLoader(true);
  //   try {
  //     const res = await fetch("/api/get-user-balance");
  //     const data = await res.json();
  //     if (res.ok && data.balance >= 0.20) {
  //       router.push("/voiceCall");
  //       setLoader(false);
  //     } else {
  //       showToast("Low balance! Please add credits to continue.", "info");
  //       router.push("/#pricing");
  //       setLoader(false);
  //     }
  //   } catch (e) {
  //     showToast("Failed to check balance. Please try again.", "error");
  //     setLoader(false);
  //   }
  // };

  const onClick = (index: number) => {
    switch (index) {
      case 1:
        handlePayment(Number(process.env.TESTAMOUNT) || 100)
        break;
      case 2:
        handlePayment(250)
        break;
      case 3:
        handlePayment(500)
        break;

    }
  }

  return (
    <Card
      aria-labelledby={`pricing-${cardKey}-title`}
      className={`relative overflow-hidden border-0 transition-transform duration-200 ${highlighted ? "scale-[1.03] shadow-2xl" : "hover:shadow-xl"
        }`}
    >
      <div className={`absolute -top-8 -left-10 h-36 w-72 rounded-full bg-gradient-to-br ${accent} opacity-25 blur-2xl pointer-events-none`} />

      <CardHeader className="p-6 pt-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle id={`pricing-${cardKey}-title`} className="text-lg font-semibold tracking-tight">
              {title}
            </CardTitle>
            {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold leading-none">{price}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 pt-0">
        <div className="mb-6 flex flex-col gap-3">
          <div className={`flex items-center justify-between rounded-lg border p-3`}>
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${accent} text-white font-semibold`}>
                {price}
              </div>
            </div>

            <Button
              size="sm"
              variant={buttonVariant}
              data-amount={numericAmount}
              aria-label={`Add ${price} to wallet`}
              className={`min-w-[140px] ${highlighted ? "shadow-[0_8px_30px_rgba(99,102,241,0.12)]" : ""}`}
              onClick={() => onClick(cardKey)}
              disabled={loader}
            >
              {loader ? (
                <Loader2 className="animate-spin h-5 w-5 mr-2" />
              ) : buttonText}
            </Button>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div>Balance never expires</div>
            <div className="flex items-center gap-2">
              <div className="rounded px-2 py-1 text-[11px] bg-muted-foreground/5">Secure</div>
              {highlighted && <div className="rounded px-2 py-1 text-[11px] bg-primary text-primary-foreground">Popular</div>}
            </div>
          </div>
        </div>

        <div className="mt-4 text-xs text-muted-foreground">Tip: You can add a custom amount from the pricing section if you need a different value.</div>
      </CardContent>
    </Card>
  );
}
