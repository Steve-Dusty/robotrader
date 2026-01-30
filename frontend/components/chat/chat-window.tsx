"use client";

import { useEffect, useRef } from "react";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";
import { Zap } from "lucide-react";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatWindowProps {
  messages: Message[];
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatWindow({ messages, onSend, disabled, placeholder }: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-1">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4">
            <div className="text-center max-w-sm">
              <div className="mb-4 w-12 h-12 rounded-xl bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center mx-auto">
                <Zap className="w-5 h-5 text-[#f59e0b]" />
              </div>
              <h3 className="text-sm font-semibold text-[#fafafa] mb-1">Start a conversation</h3>
              <p className="text-xs text-[#71717a]">Ask questions about performance, risk, or implementation</p>
            </div>
          </div>
        ) : (
          <div className="py-4">
            {messages.map((msg, idx) => (
              <ChatMessage key={idx} role={msg.role} content={msg.content} />
            ))}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <ChatInput onSend={onSend} disabled={disabled} placeholder={placeholder} />
    </div>
  );
}
