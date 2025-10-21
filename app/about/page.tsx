import Link from "next/link";
import { Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import ProfileDialog from "@/components/profile-dialog";
import Footer from "@/components/footer";

export const metadata = {
    title: "About — TechInterviewAI",
    description: "About TechInterviewAI — our mission, values, and team.",
};

export default async function About() {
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
                    <div className="mx-auto max-w-4xl space-y-8">
                        <div className="rounded-lg border bg-background p-6">
                            <h1 className="text-3xl font-bold">About TechInterviewAI</h1>
                            <p className="mt-2 text-muted-foreground">We build intelligent interview practice tools that help developers learn, practice, and get hired.</p>
                        </div>

                        <section className="rounded-lg border bg-background p-6">
                            <h2 className="text-xl font-semibold">Our Mission</h2>
                            <p className="mt-3 text-muted-foreground">
                                To democratize technical interview preparation by providing realistic, actionable, and personalized practice powered by AI. We want every developer — regardless of background — to feel confident walking into an interview.
                            </p>
                        </section>

                        <section className="rounded-lg border bg-background p-6">
                            <h2 className="text-xl font-semibold">What We Value</h2>
                            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="rounded-md p-4 border bg-muted">
                                    <h3 className="font-medium">Practical Learning</h3>
                                    <p className="mt-2 text-sm text-muted-foreground">Hands-on problems, clear feedback, and real interview formats.</p>
                                </div>
                                <div className="rounded-md p-4 border bg-muted">
                                    <h3 className="font-medium">Fairness</h3>
                                    <p className="mt-2 text-sm text-muted-foreground">We design our systems to be inclusive and avoid bias in evaluation and feedback.</p>
                                </div>
                                <div className="rounded-md p-4 border bg-muted">
                                    <h3 className="font-medium">Transparency</h3>
                                    <p className="mt-2 text-sm text-muted-foreground">We explain how the AI evaluates answers and which areas to improve.</p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-lg border bg-background p-6">
                            <h2 className="text-xl font-semibold">How We Work</h2>
                            <p className="mt-3 text-muted-foreground">
                                Our AI simulates interviewers that ask theoretical and coding questions, evaluates responses, and provides step-by-step feedback. We continuously improve the models with anonymized usage data and expert review.
                            </p>
                        </section>

                        <section className="rounded-lg border bg-background p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-semibold">Join our mission</h2>
                                <p className="mt-2 text-muted-foreground">Whether you're preparing for interviews or want to contribute, we'd love to hear from you.</p>
                            </div>
                            <div className="flex gap-2">
                                <Link href="/getstarted">
                                    <Button size="lg">Start Practicing</Button>
                                </Link>
                                <Link href="/contact" className="text-sm self-center text-primary hover:underline">Contact Us</Link>
                            </div>
                        </section>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
