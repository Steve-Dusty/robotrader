"use client";

import { X } from "lucide-react";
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
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-slate-800 bg-slate-900/95 backdrop-blur-sm flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded bg-sky-500/10">
            <svg className="w-4 h-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-50">{title}</h2>
            <p className="text-xs text-slate-400">Ask about your strategies</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-7 w-7 p-0 hover:bg-slate-800"
        >
          <X className="h-4 w-4 text-slate-400" />
        </Button>
      </div>
      <div className="flex-1 overflow-hidden bg-slate-950">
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

