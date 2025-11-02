"use client"

import React, { useState } from 'react';
import { IndianRupee, DollarSign, X, Check } from 'lucide-react';

type Props = {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    selectedCurrency: string | null;
    setSelectedCurrency: (id: string) => void;
};

export default function CurrencyModal({
    isOpen,
    setIsOpen,
    selectedCurrency,
    setSelectedCurrency,
}: Props) {
    const [hoveredCurrency, setHoveredCurrency] = useState<string | null>(null);

    const currencies = [
        {
            id: 'inr',
            name: 'Indian Rupee',
            symbol: '₹',
            code: 'INR',
            icon: IndianRupee,
            gradient: 'from-amber-400 to-orange-500',
            glowColor: 'rgba(251, 146, 60, 0.25)',
            borderGlow: 'shadow-[0_0_30px_rgba(251,146,60,0.15)]'
        },
        {
            id: 'usd',
            name: 'US Dollar',
            symbol: '$',
            code: 'USD',
            icon: DollarSign,
            gradient: 'from-primary to-purple-600',
            glowColor: 'rgba(99, 102, 241, 0.25)',
            borderGlow: 'shadow-[0_0_30px_rgba(99,102,241,0.15)]'
        }
    ];

    const handleCurrencySelect = (currencyId: any) => {
        setSelectedCurrency(currencyId);
        // Simulate selection and close
        setTimeout(() => {
            setIsOpen(false);
            console.log('Selected currency:', currencyId);
        }, 400);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsOpen(false)}>
            <div className="relative w-full max-w-md bg-background rounded-2xl shadow-2xl border animate-in zoom-in-95 duration-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                {/* Decorative gradient blur - top */}
                <div className="absolute -top-8 -right-10 h-36 w-72 rounded-full bg-gradient-to-br from-primary to-purple-600 opacity-25 blur-2xl pointer-events-none" />

                {/* Close Button */}
                <button
                    onClick={() => setIsOpen(false)}
                    className="absolute right-4 top-4 z-10 rounded-full p-2 hover:bg-muted transition-colors"
                >
                    <X className="h-4 w-4" />
                </button>

                {/* Header */}
                <div className="relative text-center pt-8 pb-6 px-6">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <div className="flex gap-1">
                            <IndianRupee className="h-6 w-6 text-primary" />
                            <DollarSign className="h-6 w-6 text-primary" />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight mb-2">
                        Choose Your Currency
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Select your preferred payment currency
                    </p>
                </div>

                {/* Currency Options */}
                <div className="relative px-6 pb-8 space-y-3">
                    {currencies.map((currency) => {
                        const Icon = currency.icon;
                        const isSelected = selectedCurrency === currency.id;
                        const isHovered = hoveredCurrency === currency.id;

                        return (
                            <button
                                key={currency.id}
                                onClick={() => handleCurrencySelect(currency.id)}
                                onMouseEnter={() => setHoveredCurrency(currency.id as any)}
                                onMouseLeave={() => setHoveredCurrency(null)}
                                className={`
                  relative w-full rounded-xl border transition-all duration-300 overflow-hidden
                  ${isSelected
                                        ? `border-primary/50 ${currency.borderGlow} scale-[1.02]`
                                        : isHovered
                                            ? 'border-primary/30 scale-[1.01]'
                                            : 'border-border hover:border-primary/20'
                                    }
                `}
                            >
                                {/* Gradient background blur */}
                                <div
                                    className={`
                    absolute -top-8 -left-10 h-36 w-72 rounded-full 
                    bg-gradient-to-br ${currency.gradient} blur-2xl pointer-events-none
                    transition-opacity duration-300
                    ${isHovered || isSelected ? 'opacity-25' : 'opacity-0'}
                  `}
                                />

                                <div className="relative p-5 flex items-center justify-between">
                                    {/* Left Side */}
                                    <div className="flex items-center gap-4">
                                        <div className={`
                      flex items-center justify-center w-12 h-12 rounded-lg
                      bg-gradient-to-br ${currency.gradient} shadow-lg
                      transform transition-transform duration-300
                      ${isHovered || isSelected ? 'scale-110' : 'scale-100'}
                    `}>
                                            <Icon className="h-6 w-6 text-white" />
                                        </div>
                                        <div className="text-left">
                                            <div className="font-semibold text-lg tracking-tight">{currency.name}</div>
                                            <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                                                <span className="font-mono font-semibold">{currency.symbol}</span>
                                                <span className="text-xs">{currency.code}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Side - Checkmark */}
                                    <div className={`
                    flex items-center justify-center w-8 h-8 rounded-full
                    bg-primary transition-all duration-300
                    ${isSelected
                                            ? 'scale-100 opacity-100'
                                            : 'scale-0 opacity-0'
                                        }
                  `}>
                                        <Check className="h-5 w-5 text-primary-foreground" />
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Footer */}
                <div className="relative px-6 pb-6">
                    <div className="text-center rounded-lg border p-3 bg-muted/30">
                        <p className="text-xs text-muted-foreground">
                            Balance never expires • Secure payments
                        </p>
                    </div>
                </div>

                {/* Decorative gradient blur - bottom */}
                <div className="absolute -bottom-8 -left-10 h-36 w-72 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 opacity-20 blur-2xl pointer-events-none" />
            </div>
        </div>
    );
}
