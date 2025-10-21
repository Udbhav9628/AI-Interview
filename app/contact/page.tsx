import Link from "next/link";
import { Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import ProfileDialog from "@/components/profile-dialog";
import Footer from "@/components/footer";

export const metadata = {
    title: "Contact — TechInterviewAI",
    description: "Get in touch with TechInterviewAI support.",
};

export default async function Contact() {
    const session = await getServerSession(authOptions);

    return (
        <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container relative flex h-16 items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-xl">
                        <Code className="h-6 w-6 text-primary" />
                        <span>TechInterviewAI</span>
                    </div>
                    <div className="flex items-center gap-4">
                        {session ? (
                            <ProfileDialog session={session} />
                        ) : (
                            <Link href="/getstarted" passHref>
                                <Button size="sm">Get Started</Button>
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            <main className="flex-1 py-16">
                <div className="container px-4 md:px-6">
                    <div className="mx-auto max-w-3xl space-y-6 text-center">
                        <div className="rounded-lg border bg-background p-6">
                            <h1 className="text-2xl font-bold">Contact Us</h1>
                            <p className="mt-2 text-sm text-muted-foreground">We're here to help</p>
                        </div>

                        <div className="rounded-lg border bg-background p-8 flex flex-col items-center justify-center space-y-4">
                            <h2 className="text-lg font-semibold">Reach Out Anytime</h2>
                            <p className="text-muted-foreground max-w-[500px]">
                                Have a question, suggestion, or issue? Our team is happy to help.
                            </p>
                            <a
                                href={`mailto:support@aiinterview.dev?subject=${encodeURIComponent(
                                    "Support Request — TechInterviewAI"
                                )}&body=${encodeURIComponent("Hi team,\n\nI need help with...")}`}
                                className="text-primary text-lg font-medium hover:underline"
                            >
                                support@aiinterview.dev
                            </a>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
