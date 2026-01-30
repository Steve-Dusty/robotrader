"use client";

import { X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow, Message } from "./chat-window";

interface ChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  onSend: (message: string) => void;
  disabled?: boolean;
  title?: string;
}

export function ChatSidebar({
  isOpen,
  onClose,
  messages,
  onSend,
  disabled,
  title = "Deck Chat",
}: ChatSidebarProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-[rgba(255,255,255,0.08)] bg-[#111113]/98 backdrop-blur-xl flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)] bg-[#0c0c0e]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
            <Zap className="w-4 h-4 text-[#f59e0b]" />
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-[#fafafa]">{title}</h2>
            <p className="text-[11px] text-[#71717a]">Ask about your strategies</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 overflow-hidden bg-[#09090b]">
        <ChatWindow
          messages={messages}
          onSend={onSend}
          disabled={disabled}
          placeholder="Ask about your deck..."
        />
      </div>
    </div>
  );
}
