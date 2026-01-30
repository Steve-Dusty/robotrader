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
        className="absolute inset-0 bg-black/90 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-4xl h-[80vh] max-h-[700px] bg-slate-900 border border-slate-800 rounded-lg shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded bg-sky-500/10">
              <MessageCircle className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-50">{title}</h2>
              <p className="text-xs text-slate-400">Ask questions about this strategy</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-slate-800"
          >
            <X className="h-4 w-4 text-slate-400" />
          </Button>
        </div>
        <div className="flex-1 overflow-hidden bg-slate-950">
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

