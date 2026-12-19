# TechInterviewAI — AI Voice Mock Interviewer

**Practice technical interviews by talking to an AI interviewer that listens, asks follow-ups, and gives you a scored report.**

🔗 **Live:** [techinterview-ai.vercel.app](https://techinterview-ai.vercel.app)

![TechInterviewAI](public/og-image.png)

A full-stack, production-deployed SaaS built with **Next.js 15, TypeScript, OpenAI, Google Cloud Text-to-Speech, Pinecone and Firebase**, with Google sign-in and a Razorpay-powered credit wallet. Candidates pick a technology, target company and interview focus, then hold a real-time **voice conversation** with "Emily", an AI senior tech lead who adapts her questions to their answers and remembers past sessions.

---

## ✨ Features

- **Real-time voice interviews.** Speak your answers. They are transcribed with OpenAI Whisper, and the interviewer replies out loud with natural Google Chirp 3 HD voices.
- **Personalised interviews.** Choose from 35+ technologies (Java, Python, React, Go, Rust, …), a target company, your experience level and a focus area: Coding/DSA, System Design, OOD, CS Fundamentals, Domain-Specific or Mixed.
- **Remembers past sessions.** Previous answers are embedded into a vector database, so the interviewer avoids repeating questions and builds on what you have already covered.
- **Adaptive next-interview plan.** After each session, an LLM analyses the full conversation and stores a tailored plan for your next interview, targeting your weak areas.
- **Detailed feedback report.** Each question is scored from 1 to 5 with strengths and areas for improvement, plus an overall summary.
- **Code answers.** Paste or write code in a built-in Monaco editor and the interviewer reviews it.
- **Credit wallet and payments.** Pay-per-interview credits with Razorpay checkout. Pricing in INR or USD is chosen automatically from the visitor's country.
- **Google sign-in** with NextAuth.

---

## 🏗️ How it works

```mermaid
flowchart LR
    U[Candidate<br/>browser] -- voice --> T[/api/transcribe<br/>OpenAI Whisper/]
    T -- text --> C[/api/chat<br/>Edge runtime/]
    C -- streamed tokens --> L[OpenAI GPT-4o]
    C -- each finished sentence --> G[Google Cloud TTS<br/>Chirp 3 HD]
    C -- SSE: text + audio chunks --> U
    U -- Q&A pairs --> V[/api/upsert & /api/query/]
    V <--> P[(Pinecone<br/>vector memory)]
    V <--> F[(Firestore<br/>users, Q&A, payments)]
    U -- end of interview --> N[/api/next-instruction<br/>plan next session/]
    R[Razorpay] -- signed webhook --> W[/api/razorpay-webhook/] --> F
```

1. The candidate's speech is recorded in the browser and sent to **Whisper** for transcription.
2. `/api/chat` streams the LLM reply. **As soon as each sentence finishes, it is sent to Text-to-Speech**, and the audio is streamed back over Server-Sent Events. The interviewer starts speaking before the full reply has been generated.
3. Each question and answer pair is saved to **Firestore** and embedded into **Pinecone**. Before new questions, relevant history is retrieved (RAG) and added to the interviewer's context.
4. When the interview ends, the full conversation is analysed to produce the **feedback report** and a **plan for the next session**.

---

## 🔧 Engineering highlights

- **Low-latency voice pipeline.** Speech is synthesised sentence by sentence while the LLM is still streaming, instead of waiting for the full answer, which greatly cuts the time to first audio. The chat route runs on the **Edge runtime** and signs Google service-account tokens itself with `jose`, without Google SDKs.
- **Retrieval-augmented memory.** Each user's answers are stored as embeddings in Pinecone (via LangChain), filtered by user, and retrieved by similarity to keep sessions coherent across days.
- **Token-budgeted context building.** The next-interview planner counts tokens and trims stored history to fit within model and rate limits, keeping the most relevant recent context.
- **Payments done safely.** Razorpay webhooks are verified with HMAC signatures. Payments are recorded and credited in a single **Firestore transaction keyed by payment ID**, so webhook retries can't credit twice. Credit deductions are transactional too, so balances can't go negative or be double-spent.
- **Secure API design.** Every API route derives the user from the NextAuth session, never from client-supplied IDs. Client-writable fields are allow-listed, and chat input is restricted to user and assistant messages with size limits, which prevents prompt-injection and cost abuse.
- **Geo-aware pricing.** Next.js middleware reads Vercel's geolocation header to set INR or USD pricing with no extra request.
- **Structured LLM output.** Feedback reports and interview plans are generated as strict JSON schemas, using JSON mode for the planner and defensive parsing as a fallback, so the UI always receives a well-formed report.

---

## 🧰 Tech stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15 (App Router), React, TypeScript, Tailwind CSS, shadcn/ui (Radix), Framer Motion, Zustand, Monaco Editor |
| **Backend** | Next.js Route Handlers (Node.js and Edge runtimes), Server-Sent Events |
| **AI** | OpenAI GPT-4o (chat and analysis), Whisper (speech-to-text), OpenAI embeddings, LangChain |
| **Voice** | Google Cloud Text-to-Speech (Chirp 3 HD voices) |
| **Data** | Firebase Firestore, Pinecone vector database |
| **Auth** | NextAuth.js with Google OAuth (JWT sessions) |
| **Payments** | Razorpay (orders, checkout, signed webhooks) |
| **Infra** | Vercel (hosting, Edge, Analytics, Speed Insights) |

---

## 📁 Project structure

```
app/
  api/
    chat/                 # Streaming interviewer replies + sentence-level TTS (Edge)
    transcribe/           # Whisper speech-to-text (Edge)
    query/ upsert/        # Pinecone RAG memory + Firestore Q&A history
    next-instruction/     # LLM-generated plan for the next interview
    create-order/         # Razorpay order creation
    razorpay-webhook/     # Verified, idempotent wallet top-ups
    deduct-credits/       # Transactional per-interview billing
    save-user/ check-user/ get-user-balance/
  voiceCall/              # Live interview screen
  feedback/               # Scored feedback report
  preferences/            # Onboarding: tech, company, experience, focus
components/               # UI, voice and transcription widgets, code editor modal
lib/
  prompts.ts              # Interviewer persona, interview plans, feedback schema
  auth.ts                 # Session helper shared by API routes (Node + Edge)
  accessToken.ts          # Google service-account token signing (Edge-safe)
  edgeVectorStore.ts      # Pinecone vector store setup
middleware.ts             # Geo-based currency selection
```

---

## 🚀 Running locally

**Prerequisites:** Node.js 20+, pnpm, and accounts for OpenAI, Google Cloud (Text-to-Speech), Firebase, Pinecone and Razorpay.

```bash
git clone https://github.com/Udbhav9628/AI-Interview.git
cd AI-Interview
pnpm install
```

Create a `.env.local` file with the following variables. Never commit it.

```bash
# Auth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=            # openssl rand -base64 32
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# OpenAI
OPENAI_API_KEY=
OPENAI_MODEL_CHAT=gpt-4o
OPENAI_MODEL_NEXT_INSTRUCTION=gpt-4o

# Google Cloud Text-to-Speech
GCP_PROJECT_ID=
GCP_SA_KEY_JSON=            # service account key JSON (role: Service Usage Consumer)

# Firebase Admin
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# Pinecone
PINECONE_API_KEY=
PINECONE_INDEX=

# Razorpay
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

```bash
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

---

## 👤 Author

**Udbhav Vikram Singh** · [GitHub @Udbhav9628](https://github.com/Udbhav9628)

Designed, built and deployed end to end: product, UI, AI pipeline, payments and infrastructure.
