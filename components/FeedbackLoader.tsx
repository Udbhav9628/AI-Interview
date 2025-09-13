"use client"
import React, { useState, useEffect } from 'react';
import { Brain, Target, Lightbulb, CheckCircle } from 'lucide-react';

const FeedbackLoader = () => {
    const [currentStep, setCurrentStep] = useState(0);

    const steps = [
        {
            icon: Brain,
            title: "Analyzing responses...",
        },
        {
            icon: Target,
            title: "Evaluating performance...",
        },
        {
            icon: Lightbulb,
            title: "Generating insights...",
        },
        {
            icon: CheckCircle,
            title: "Almost ready!",
        }
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentStep(prev => (prev + 1) % steps.length);
        }, 1500);

        return () => clearInterval(interval);
    }, []);

    const currentStepData = steps[currentStep];
    const IconComponent = currentStepData.icon;

    return (
        <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'transparent' }}>
            <div className="w-full max-w-md">
                <div className="text-center space-y-8">

                    {/* Icon */}
                    <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-5 shadow-xl transition-all duration-500">
                        <IconComponent className="w-full h-full text-white transition-all duration-300" />
                    </div>

                    {/* Title */}
                    <div className="space-y-2">
                        <h1 className="text-2xl font-semibold text-white transition-all duration-300">
                            {currentStepData.title}
                        </h1>
                    </div>

                    {/* Pulsing dots loader */}
                    <div className="flex justify-center space-x-1">
                        {[0, 1, 2].map((i) => (
                            <div
                                key={i}
                                className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"
                                style={{
                                    animationDelay: `${i * 0.3}s`,
                                    animationDuration: '1.2s'
                                }}
                            />
                        ))}
                    </div>

                    {/* Step dots
                    <div className="flex justify-center space-x-2">
                        {steps.map((_, index) => (
                            <div
                                key={index}
                                className={`w-2 h-2 rounded-full transition-all duration-300 ${index === currentStep ? 'bg-indigo-500 scale-125' : 'bg-gray-600'
                                    }`}
                            />
                        ))}
                    </div> */}

                    {/* Message */}
                    <p className="text-sm text-gray-400">
                        This will take just a moment...
                    </p>
                </div>
            </div>
        </div>
    );
};

export default FeedbackLoader;