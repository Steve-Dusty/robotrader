"use client";

import { useState, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, placeholder = "Type your message..." }: ChatInputProps) {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSend(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex gap-2 p-4 border-t border-[rgba(255,255,255,0.06)] bg-[#0c0c0e]">
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1 h-10 px-4 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-lg text-[13px] text-[#fafafa] placeholder:text-[#71717a] focus:outline-none focus:border-[rgba(245,158,11,0.5)] transition-all disabled:opacity-50"
      />
      <Button
        onClick={handleSend}
        disabled={disabled || !message.trim()}
        className="h-10 px-4"
      >
        <Send className="h-4 w-4 mr-2" />
        Send
      </Button>
    </div>
  );
}
