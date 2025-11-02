import Link from "next/link";
import { Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import ProfileDialog from "@/components/profile-dialog";
import Footer from "@/components/footer";

export const metadata = {
    title: "Terms of Service — TechInterviewAI",
    description: "Terms and conditions for using TechInterviewAI",
};

export default async function TermsOfService() {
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
                            <h1 className="text-2xl font-bold">Terms of Service</h1>
                            <p className="mt-2 text-sm text-muted-foreground">Last updated: October 21, 2025</p>
                        </div>

                        <article className="space-y-6">
                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">1. Introduction</h2>
                                <p className="mt-2 text-muted-foreground">
                                    These Terms of Service ("Terms") govern your access to and use of TechInterviewAI ("the Service"). By using the Service you agree to these Terms. If you don’t agree, do not use the Service.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">2. Who Can Use the Service</h2>
                                <p className="mt-2 text-muted-foreground">
                                    You must be at least 13 years old (or older if local laws require) and able to enter into a binding agreement to use the Service. You are responsible for any activity that occurs through your account.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">3. Account &amp; Access</h2>
                                <p className="mt-2 text-muted-foreground">
                                    Certain features require an account. You agree to provide accurate information and to keep your credentials secure. You are responsible for all actions taken from your account.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">4. Payments, Wallet &amp; Refunds</h2>
                                <p className="mt-2 text-muted-foreground">
                                    TechInterviewAI uses a wallet system to pay for interview sessions. Pricing, taxes, and billing details are shown before you complete a payment. Wallet top-ups are non-refundable.
                                </p>

                                <p className="mt-2 text-muted-foreground">
                                    However, if your payment is successfully processed but the amount is not credited to your wallet, please contact us at <strong>support@aiinterview.dev</strong>. We will verify the transaction and process the refund if applicable.
                                </p>

                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">5. User Conduct</h2>
                                <p className="mt-2 text-muted-foreground">
                                    You agree not to: (a) use the Service for illegal activities; (b) attempt to reverse-engineer or attack the Service; (c) upload malicious content or content that violates others’ rights; or (d) impersonate others.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">6. Content &amp; Intellectual Property</h2>
                                <p className="mt-2 text-muted-foreground">
                                    All content, designs, trademarks, and software provided by TechInterviewAI are owned or licensed by us. You may not reproduce or redistribute our proprietary content without permission. You retain ownership of the content you provide, but you grant TechInterviewAI a license to use it to operate and improve the Service.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">7. AI Responses, Accuracy &amp; Use</h2>
                                <p className="mt-2 text-muted-foreground">
                                    The Service includes AI-generated feedback and content. AI outputs are provided for educational and training purposes and may be incomplete or inaccurate. Do not rely solely on AI outputs for high-stakes decisions.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">8. Disclaimers</h2>
                                <p className="mt-2 text-muted-foreground">
                                    The service is provided “as is” without warranties of any kind, express or implied. To the fullest extent permitted by law, TechInterviewAI disclaims all warranties, including merchantability, fitness for a particular purpose, and non-infringement.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">9. Limitation of Liability</h2>
                                <p className="mt-2 text-muted-foreground">
                                    To the maximum extent permitted by law, TechInterviewAI shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or for any loss of profits, revenue, or data.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">10. Termination</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We may suspend or terminate your access for violations of these Terms or for any reason with notice where required by law.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">11. Governing Law</h2>
                                <p className="mt-2 text-muted-foreground">
                                    These Terms are governed by the laws of the jurisdiction where TechInterviewAI is incorporated, unless otherwise required by applicable law.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">12. Changes to These Terms</h2>
                                <p className="mt-2 text-muted-foreground">
                                    We may update these Terms from time to time. If we make material changes we will provide notice (for example via email or in-app). Continued use after changes constitutes acceptance.
                                </p>
                            </section>

                            <section className="rounded-lg border bg-background p-6">
                                <h2 className="text-lg font-semibold">13. Contact</h2>
                                <p className="mt-2 text-muted-foreground">
                                    Questions about these Terms? contact us at <a className="text-primary hover:underline">support@aiinterview.dev</a>.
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