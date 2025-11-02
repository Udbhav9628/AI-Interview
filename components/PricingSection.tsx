"use client";

import { useState } from "react";
import PricingCard from "@/components/pricing-card";
import BonusPricingCard from "@/components/ui/BonusPricingCard";
import AddAmountTrigger from "@/components/AddAmountTrigger";
import { useSession } from "next-auth/react";
import CurrencyModal from "@/components/CurrencyModal";

type Props = {
    starter: number;
    popular: number;
    power: number;
};

export default function PricingSection({ starter, popular, power }: Props) {
    const { data: session } = useSession();

    // moved to props for the modal (per your earlier constraint)
    const [isOpen, setIsOpen] = useState(false);
    const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);

    const openCurrencyModal = (amount: number) => {
        // you can stash amount in some state if you want to use it after currency selection
        setSelectedCurrency(null);
        setIsOpen(true);
    };

    return (
        <section id="pricing" className="py-16 md:py-24 bg-muted">
            {/* Currency chooser modal */}
            <CurrencyModal
                isOpen={isOpen}
                setIsOpen={setIsOpen}
                selectedCurrency={selectedCurrency}
                setSelectedCurrency={setSelectedCurrency}
            />

            <div className="container px-4 md:px-6">
                <div className="flex flex-col items-center justify-center space-y-4 text-center">
                    <div className="space-y-2">
                        <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                            Pricing
                        </div>
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                            Simple, Pay-As-You-Go Pricing
                        </h2>
                        <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                            Add funds to your wallet and practice at your own pace. Each interview costs just ₹10. Your balance never expires!
                        </p>
                    </div>
                </div>

                <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 min-[981px]:grid-cols-3 mt-12">
                    {!session ? (
                        <>
                            <BonusPricingCard />
                            <PricingCard
                                cardKey={2}
                                title="Popular Pack"
                                price={`$${starter}`}
                                description="Most popular choice"
                                buttonText={`Add $${popular} to Wallet`}
                                buttonVariant="default"
                                highlighted={true}
                                actualAmount={starter}
                                onAddClick={openCurrencyModal}   // <- open modal
                            />
                            <PricingCard
                                cardKey={3}
                                title="Power Pack"
                                price={`$${power}`}
                                description="Pro prep plan"
                                buttonText={`Add $${power} to Wallet`}
                                buttonVariant="outline"
                                actualAmount={popular}
                                onAddClick={openCurrencyModal}
                            />
                        </>
                    ) : (
                        <>
                            <PricingCard
                                cardKey={1}
                                title="Starter Pack"
                                price={`$${starter}`}
                                description="Perfect for getting started"
                                buttonText={`Add $${starter} to Wallet`}
                                buttonVariant="outline"
                                actualAmount={starter}
                                onAddClick={openCurrencyModal}
                            />
                            <PricingCard
                                cardKey={2}
                                title="Popular Pack"
                                price={`$${popular}`}
                                description="Most popular choice"
                                buttonText={`Add $${popular} to Wallet`}
                                buttonVariant="default"
                                highlighted
                                actualAmount={popular}
                                onAddClick={openCurrencyModal}
                            />
                            <PricingCard
                                cardKey={3}
                                title="Power Pack"
                                price={`$${power}`}
                                description="Pro prep plan"
                                buttonText={`Add $${power} to Wallet`}
                                buttonVariant="outline"
                                actualAmount={power}
                                onAddClick={openCurrencyModal}
                            />
                        </>
                    )}
                </div>

                <div className="mt-8 text-center">
                    <p className="text-muted-foreground text-sm">
                        Need a custom amount?{" "}
                        <AddAmountTrigger />
                    </p>
                </div>
            </div>
        </section>
    );
}
