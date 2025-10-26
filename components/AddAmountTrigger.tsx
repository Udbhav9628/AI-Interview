"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import AddAmountModal from "@/components/AddAmountModal";

export default function AddAmountTrigger() {
    const router = useRouter();
    const { data: session } = useSession();

    const [showAddAmount, setShowAddAmount] = useState(false)

    return (
        <>
            <Button
                variant="link"
                className="p-0 h-auto font-semibold"
                onClick={() => {
                    if (!session) {
                        router.push("/getstarted");
                        return
                    } else {
                        setShowAddAmount(true)
                    }
                }}
            >
                Add any amount to your wallet
            </Button>
            <AddAmountModal open={showAddAmount} onOpenChange={setShowAddAmount} />
        </>
    )
}