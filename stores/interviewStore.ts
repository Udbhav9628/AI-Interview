// src/stores/interviewStore.ts
"use client";

import { create } from "zustand";

export interface ConversationItem {
  role: "assistant" | "user";
  content: string;
}

export interface InterviewState {
  userProfile: any | null;
  entireConversation: ConversationItem[];
  setUserProfile: (p: any | null) => void;
  setEntireConversation: (c: ConversationItem[]) => void;
  clear: () => void;
}

export const useInterviewStore = create<InterviewState>((set) => ({
  userProfile: null,
  entireConversation: [],
  setUserProfile: (p) => set(() => ({ userProfile: p })),
  setEntireConversation: (c) => set(() => ({ entireConversation: c })),
  clear: () => set(() => ({ userProfile: null, entireConversation: [] })),
}));
