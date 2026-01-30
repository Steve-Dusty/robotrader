"use client";

import { X, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow, Message } from "./chat-window";

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  onSend: (message: string) => void;
  disabled?: boolean;
  title?: string;
}

export function ChatModal({
  isOpen,
  onClose,
  messages,
  onSend,
  disabled,
  title = "Strategy Chat",
}: ChatModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#09090b]/90 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-3xl h-[75vh] max-h-[650px] bg-[#111113] border border-[rgba(255,255,255,0.1)] rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.06)] bg-[#0c0c0e]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.2)] flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-[#f59e0b]" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-[#fafafa]">{title}</h2>
              <p className="text-[11px] text-[#71717a]">Ask questions about this strategy</p>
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
            placeholder="Ask about this strategy..."
          />
        </div>
      </div>
    </div>
  );
}
