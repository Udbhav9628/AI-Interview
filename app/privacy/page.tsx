import Link from "next/link";
import { Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import ProfileDialog from "@/components/profile-dialog";
import Footer from "@/components/footer";

export const metadata = {
    title: "Privacy Policy — TechInterviewAI",
    description: "How TechInterviewAI collects, uses, and protects your personal data.",
};

export default async function PrivacyPolicy() {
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
                    <div className="mx-auto max-w-3xl space-y-6">
                        <div className="rounded-lg border bg-background p-6">
                            <h1 className="text-2xl font-bold">Privacy Policy</h1>
                            <p className="mt-2 text-sm text-muted-foreground">Last updated: October 21, 2025</p>
                        </div>

                        <article className="space-y-6">
                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">1. Introduction</h2>
                                <p className="mt-2 text-muted-foreground">
                                    TechInterviewAI ("we", "us", "our") respects your privacy. This Privacy Policy explains how we collect, use, disclose, and protect personal data when you use our website and services.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">2. Information We Collect</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We may collect the following types of information:
                                </p>
                                <ul className="list-inside list-disc mt-2 text-muted-foreground">
                                    <li>Account data: name, email, profile information.</li>
                                    <li>Usage data: pages visited, features used, timestamps, performance metrics.</li>
                                    <li>Payment data: billing details processed by our payment provider (we do not store full card details).</li>
                                    <li>Content you provide: code snippets, answers, uploads used during practice sessions.</li>
                                </ul>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">3. How We Use Information</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We use collected data to: provide and maintain the Service, personalize the experience, process payments, analyze usage, improve features, and communicate with you.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">4. Cookies &amp; Tracking</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We use cookies and similar technologies to operate the site, remember preferences, and collect analytics. You can control cookies through your browser settings.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">5. Third-Party Services</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We use third-party services (e.g., authentication, analytics, payment processors, cloud hosting) that may process your data according to their privacy policies. We recommend reviewing those policies as well.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">6. Data Security</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We take reasonable measures to protect data from unauthorized access, disclosure, or destruction, including encryption in transit (TLS) and security best practices. However, no system is completely secure.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">7. Data Retention</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We retain personal data as needed to provide the Service, comply with legal obligations, resolve disputes, and enforce agreements. Retention periods vary by data type.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">8. Your Rights</h2>
                                <p className="mt-2 text-muted-foreground">
                                    Depending on your jurisdiction, you may have rights to access, correct, delete, or restrict processing of your personal data. To exercise these rights, contact us using the details below.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">9. Transfers &amp; International Processing</h2>
                                <p className="mt-2 text-muted-foreground">
                                    Your data may be transferred to, stored, and processed in countries other than your own. We will take steps to ensure appropriate safeguards are in place.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">10. Minors</h2>
                                <p className="mt-2 text-muted-foreground">
                                    The Service is not intended for children under 13. If we become aware we have collected personal data from a child under the applicable minimum age, we will take steps to delete it.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">11. Changes to This Policy</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We may update this Privacy Policy. We will post changes with a new "Last updated" date. Continued use after changes means you accept the updated policy.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">12. Contact</h2>
                                <p className="mt-2 text-muted-foreground">
                                    If you have questions or requests about this policy, contact us at <a className="text-primary hover:underline">support@aiinterview.dev</a>.
                                </p>
                            </section>
                        </article>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
