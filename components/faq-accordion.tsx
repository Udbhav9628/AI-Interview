import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export default function FaqAccordion() {
  const faqs = [
    {
      question: "What technologies does TechInterviewAI cover?",
      answer:
        "TechInterviewAI covers a wide range of technologies including JavaScript, Python, Java, C++, React, Node.js, SQL, system design, data structures, algorithms, and more. We regularly update our question bank to keep up with industry trends.",
    },
    {
      question: "How realistic are the AI interviews?",
      answer:
        "Our AI interviews are designed to closely mimic real technical interviews. We've trained our AI on thousands of actual interview questions from top tech companies and continuously refine our models based on user feedback and industry changes.",
    },
    {
      question: "Can I practice for specific companies?",
      answer:
        "Yes! Our Pro and Team plans include company-specific interview preparation for major tech companies like Google, Amazon, Microsoft, Facebook, and many others. These specialized sessions focus on the types of questions and coding challenges commonly asked by these companies.",
    },
    {
      question: "How does the feedback system work?",
      answer:
        "After each interview, our AI provides detailed feedback on your performance. This includes an assessment of your theoretical knowledge, code quality, problem-solving approach, and communication skills. We also highlight specific areas for improvement and recommend resources to help you strengthen those areas.",
    },
    {
      question: "Can I use TechInterviewAI on mobile devices?",
      answer:
        "Yes, TechInterviewAI is fully responsive and works on desktop, tablet, and mobile devices. However, for coding challenges, we recommend using a device with a keyboard for the best experience.",
    },
    {
      question: "Do you offer refunds?",
      answer:
        "We do not provide refunds for wallet top-ups. Once the amount is added to your wallet, it is non-refundable.\n\nHowever, if your payment goes through but the amount is not credited to your wallet, please contact us at support@aiinterview.dev. We will verify and process the refund immediately.",
    },
  ]

  return (
    <Accordion type="single" collapsible className="w-full">
      {faqs.map((faq, i) => (
        <AccordionItem key={i} value={`item-${i}`}>
          <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
          <AccordionContent className="whitespace-pre-line">{faq.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

