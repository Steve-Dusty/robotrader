"use client";

import { cn } from "@/lib/utils";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

export function ChatMessage({ role, content }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div
      className={cn(
        "flex w-full mb-3 px-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[80%] rounded-xl px-4 py-3",
          isUser
            ? "bg-[#f59e0b] text-[#09090b]"
            : "bg-[#111113] border border-[rgba(255,255,255,0.08)] text-[#fafafa]"
        )}
      >
        <p className="text-[13px] leading-relaxed whitespace-pre-wrap">{content}</p>
      </div>
    </div>
  );
}
