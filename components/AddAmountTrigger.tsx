"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import AddAmountModal from "@/components/AddAmountModal"

export default function AddAmountTrigger() {
    const [showAddAmount, setShowAddAmount] = useState(false)

    return (
        <>
            <Button
                variant="link"
                className="p-0 h-auto font-semibold"
                onClick={() => setShowAddAmount(true)}
            >
                Add any amount to your wallet
            </Button>
            <AddAmountModal open={showAddAmount} onOpenChange={setShowAddAmount} />
        </>
    )
}