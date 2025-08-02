"use client"

import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useSession } from "next-auth/react";
import { useToast } from "./ui/toast"

interface PricingCardProps {
  cardKey: number
  title: string
  price: string
  period?: string
  description: string
  features: string[]
  buttonText: string
  buttonVariant?: "default" | "outline"
  highlighted?: boolean
}

export default function PricingCard({
  cardKey,
  title,
  price,
  period,
  description,
  features,
  buttonText,
  buttonVariant = "default",
  highlighted = false,
}: PricingCardProps) {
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
        handler: (response: any) => {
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

  const PushToPractice = async () => {
    setLoader(true);
    try {
      const res = await fetch("/api/get-user-balance");
      const data = await res.json();
      if (res.ok && data.balance >= 0.20) {
        router.push("/voiceCall");
        setLoader(false);
      } else {
        showToast("Low balance! Please add credits to continue.", "info");
        router.push("/#pricing");
        setLoader(false);
      }
    } catch (e) {
      showToast("Failed to check balance. Please try again.", "error");
      setLoader(false);
    }
  };

  const onClick = (index: number) => {
    console.log("index", index)
    switch (index) {
      case 1:
        PushToPractice()
        break;
      case 2:
        handlePayment(1)
        break;
      case 3:
        handlePayment(5)
        break;

    }
  }
  return (
    <Card
      className={cn(
        "flex flex-col justify-between transition-all",
        highlighted &&
        "border-primary shadow-md relative before:absolute before:inset-0 before:rounded-lg before:border-2 before:border-primary before:content-[''] before:-z-10 before:translate-x-2 before:translate-y-2",
      )}
    >
      <div>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl font-bold">{price}</span>
            {period && <span className="text-muted-foreground">{period}</span>}
          </div>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {features.map((feature, i) => (
              <li key={i} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span className="text-sm">{feature}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </div>
      <CardFooter className="pt-4">
        <Button
          variant={buttonVariant}
          className="w-full flex items-center justify-center"
          onClick={() => onClick(cardKey)}
          disabled={loader}
        >
          {loader ? (
            <Loader2 className="animate-spin h-5 w-5 mr-2" />
          ) : null}
          {buttonText}
        </Button>
      </CardFooter>
    </Card>
  )
}

