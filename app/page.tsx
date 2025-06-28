import Link from "next/link";
import {
  ArrowRight,
  Code,
  FileCheck,
  MessageSquare,
  Star,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import TestimonialCard from "@/components/testimonial-card";
import FeatureCard from "@/components/feature-card";
import PricingCard from "@/components/pricing-card";
import FaqAccordion from "@/components/faq-accordion";
import { getServerSession } from "next-auth";
import { authOptions } from "./api/auth/[...nextauth]/route";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";

export default async function Home() {
  const session = await getServerSession(authOptions);

  function getInitials(name: string) {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container relative flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl">
            <Code className="h-6 w-6 text-primary" />
            <span>TechInterviewAI</span>
          </div>
          <nav className="hidden md:flex gap-6 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <Link href="#features" className="text-sm font-medium hover:text-primary">Features</Link>
            <Link href="#how-it-works" className="text-sm font-medium hover:text-primary">How It Works</Link>
            <Link href="#pricing" className="text-sm font-medium hover:text-primary">Pricing</Link>
            <Link href="#faq" className="text-sm font-medium hover:text-primary">FAQ</Link>
          </nav>
          <div className="flex items-center gap-4">
            {session ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    className="h-10 w-10 rounded-full border border-border bg-background hover:shadow-sm transition flex items-center justify-center"
                    aria-label="Open profile menu"
                  >
                    {session.user.image ? (
                      <img
                        src={session.user.image}
                        alt={session.user.name || "Profile"}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">
                        {getInitials(session.user?.name || "U")}
                      </span>
                    )}
                  </button>
                </DialogTrigger>

                <DialogContent className="w-96 rounded-2xl shadow-xl border border-border p-6">
                  <DialogTitle className="sr-only">Profile</DialogTitle>

                  <div className="flex flex-col items-center text-center gap-3">
                    <div className="relative h-20 w-20 rounded-full overflow-hidden bg-muted flex items-center justify-center text-2xl font-semibold text-primary">
                      {session.user.image ? (
                        <img
                          src={session.user.image}
                          alt={session.user.name || "Profile"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(session.user?.name || "U")
                      )}
                    </div>

                    <div className="text-lg font-semibold">{session.user?.name}</div>
                    <div className="text-sm text-muted-foreground">{session.user?.email}</div>
                  </div>

                  <div className="mt-4 border-t border-border pt-4 flex flex-col items-center gap-1">
                    {(() => {
                      const credits = 0;
                      return (
                        <>
                          <div className="text-xl font-bold text-primary">${credits.toFixed(2)}</div>
                          <div className="text-xs text-muted-foreground">
                            Balance • 1 session = <span className="text-primary font-medium">$0.20</span>
                          </div>
                          {credits <= 0.01 && (
                            <div className="mt-3 w-full text-center">
                              <p className="text-xs text-orange-500 font-medium">
                                Low balance! Please add credits to continue.
                              </p>
                              <Link href="#pricing" className="block mt-2">
                                <Button className="w-full" variant="default">
                                  Add Credits
                                </Button>
                              </Link>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>

                  <div className="mt-6 flex flex-col gap-2">
                    <Link href="/profile" className="w-full">
                      <Button variant="ghost" className="w-full justify-start">
                        Your Profile
                      </Button>
                    </Link>
                    <form action="/api/auth/signout" method="POST" className="w-full">
                      <Button
                        type="submit"
                        variant="ghost"
                        className="w-full justify-start text-muted-foreground hover:text-foreground"
                      >
                        Logout
                      </Button>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <>
                <Link href="/onboardingFlow" passHref>
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-20 md:py-28 bg-gradient-to-b from-background to-muted">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    Master Tech Interviews with Emily AI
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    Practice technical interviews with our AI that asks
                    theoretical questions, challenges you with coding problems,
                    and provides detailed feedback.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Link
                    href={session ? "/voiceCall" : "/onboardingFlow"}
                    passHref
                  >
                    <Button size="lg" className="gap-1">
                      Start Practicing <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button size="lg" variant="outline">
                    Watch Demo
                  </Button>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="flex">
                    {Array(5)
                      .fill(null)
                      .map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-primary text-primary"
                        />
                      ))}
                  </div>
                  <span className="text-muted-foreground">
                    Trusted by 10,000+ developers
                  </span>
                </div>
              </div>
              <div className="mx-auto lg:mx-0 relative">
                <div className="relative rounded-lg border bg-background p-2 shadow-lg">
                  <div className="rounded-md bg-muted p-4">
                    <div className="flex items-center justify-between border-b pb-2 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-red-500" />
                        <div className="h-3 w-3 rounded-full bg-yellow-500" />
                        <div className="h-3 w-3 rounded-full bg-green-500" />
                      </div>
                      <div className="text-xs font-medium">TechInterviewAI</div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                          AI
                        </div>
                        <div className="bg-muted-foreground/10 rounded-lg p-3 text-sm max-w-[80%]">
                          <p>
                            {
                              "Let's talk about data structures. Can you explain the difference between a stack and a queue?"
                            }
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 justify-end">
                        <div className="bg-primary/10 rounded-lg p-3 text-sm max-w-[80%]">
                          <p>
                            {
                              "A stack follows LIFO (Last In First Out) where elements are added and removed from the same end, while a queue follows FIFO (First In First Out) where elements are added at one end and removed from the other."
                            }
                          </p>
                        </div>
                        <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                          U
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                          AI
                        </div>
                        <div className="bg-muted-foreground/10 rounded-lg p-3 text-sm max-w-[80%]">
                          <p>
                            {
                              "Great! Now let's move to a coding challenge. Can you implement a function that reverses a linked list?"
                            }
                          </p>
                        </div>
                      </div>
                      <div className="border rounded-md p-2 bg-background">
                        <pre className="text-xs overflow-x-auto">
                          <code>{`function reverseLinkedList(head) {
  let prev = null;
  let current = head;
  
  while (current !== null) {
    let next = current.next;
    current.next = prev;
    prev = current;
    current = next;
  }
  
  return prev;
}`}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-4 -right-4 -z-10 h-full w-full rounded-lg bg-gradient-to-br from-primary to-purple-600 opacity-30 blur-2xl" />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 md:py-24">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                  Features
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Everything You Need to Ace Tech Interviews
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our AI-powered platform simulates real tech interviews,
                  helping you prepare for both theoretical and practical
                  challenges.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 mt-12">
              <FeatureCard
                icon={<MessageSquare className="h-10 w-10 text-primary" />}
                title="Theoretical Questions"
                description="Practice answering common theoretical questions on algorithms, data structures, system design, and more."
              />
              <FeatureCard
                icon={<Code className="h-10 w-10 text-primary" />}
                title="Coding Challenges"
                description="Solve real coding problems with our integrated code editor that supports multiple programming languages."
              />
              <FeatureCard
                icon={<FileCheck className="h-10 w-10 text-primary" />}
                title="Detailed Feedback"
                description="Receive comprehensive feedback on your answers, code quality, and overall performance."
              />
              <FeatureCard
                icon={<Zap className="h-10 w-10 text-primary" />}
                title="Personalized Learning"
                description="Our AI adapts to your skill level and focuses on areas where you need improvement."
              />
              <FeatureCard
                icon={<MessageSquare className="h-10 w-10 text-primary" />}
                title="Mock Interviews"
                description="Simulate full-length interviews for specific roles like Frontend, Backend, or Full Stack Developer."
              />
              <FeatureCard
                icon={<Code className="h-10 w-10 text-primary" />}
                title="Company-Specific Prep"
                description="Prepare for interviews at top tech companies with tailored question sets and challenges."
              />
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-16 md:py-24 bg-muted">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                  Process
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  How TechInterviewAI Works
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our platform makes interview preparation simple, effective,
                  and tailored to your needs.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3 mt-12">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 text-primary mb-4">
                    1
                  </div>
                  <CardTitle>Choose Your Focus</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Select the role, technologies, and difficulty level you want
                    to practice.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 text-primary mb-4">
                    2
                  </div>
                  <CardTitle>Complete the Interview</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Answer theoretical questions and solve coding challenges in
                    our interactive environment.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 text-primary mb-4">
                    3
                  </div>
                  <CardTitle>Review Feedback</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Get detailed feedback on your performance and specific areas
                    for improvement.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-16 md:py-24">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                  Testimonials
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  What Our Users Say
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Hear from developers who landed their dream jobs after
                  practicing with TechInterviewAI.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 mt-12">
              <TestimonialCard
                quote="After practicing with TechInterviewAI for just two weeks, I felt so much more confident in my actual interview. I got the job at Google!"
                author="Sarah K."
                role="Frontend Developer"
                company="Google"
              />
              <TestimonialCard
                quote="The feedback on my code was incredibly detailed and helped me identify patterns I needed to improve. This platform is a game-changer."
                author="Michael T."
                role="Backend Engineer"
                company="Microsoft"
              />
              <TestimonialCard
                quote="I was struggling with system design questions until I found TechInterviewAI. The practice interviews were almost identical to my actual interviews."
                author="Priya M."
                role="Full Stack Developer"
                company="Amazon"
              />
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-16 md:py-24 bg-muted">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                  Pricing
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Simple, Transparent Pricing
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Choose the plan that fits your interview preparation needs.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3 mt-12">
              <PricingCard
                cardKey={1}
                title="Free"
                price="Free"
                description="3 interview sessions per month. All features included, just a session limit."
                features={[
                  "3 interview sessions/month",
                  "All question types & feedback",
                  "Full access to platform features",
                ]}
                buttonText="Get Started"
                buttonVariant="outline"
              />
              <PricingCard
                cardKey={2}
                title="5 Sessions"
                price="$1"
                description="Get 5 interview sessions. All features included."
                features={[
                  "5 interview sessions",
                  "All question types & feedback",
                  "Full access to platform features",
                ]}
                buttonText="Buy 5 Sessions"
                buttonVariant="default"
                highlighted={true}
              />
              <PricingCard
                cardKey={3}
                title="Unlimited"
                price="$10"
                description="Unlimited interview sessions for a month. All features included."
                features={[
                  "Unlimited interview sessions",
                  "All question types & feedback",
                  "Full access to platform features",
                ]}
                buttonText="Go Unlimited"
                buttonVariant="outline"
              />
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-16 md:py-24">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary">
                  FAQ
                </div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Frequently Asked Questions
                </h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Find answers to common questions about TechInterviewAI.
                </p>
              </div>
            </div>
            <div className="mx-auto max-w-3xl mt-12">
              <FaqAccordion />
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 md:py-24 bg-primary text-primary-foreground">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
                  Ready to Ace Your Next Tech Interview?
                </h2>
                <p className="max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Join thousands of developers who have improved their interview
                  skills with TechInterviewAI.
                </p>
              </div>
              <div className="flex flex-col gap-2 min-[400px]:flex-row">
                <Button size="lg" variant="secondary" className="gap-1">
                  Start Practicing Now <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-primary-foreground/10 text-primary-foreground border-primary-foreground/20 hover:bg-primary-foreground/20"
                >
                  Schedule a Demo
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 md:py-0">
        <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
          <div className="flex items-center gap-2 font-bold">
            <Code className="h-5 w-5 text-primary" />
            <span>TechInterviewAI</span>
          </div>
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            © 2023 TechInterviewAI. All rights reserved.
          </p>
          <div className="flex gap-4">
            <Link
              href="#"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Terms
            </Link>
            <Link
              href="#"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              href="#"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
