"use client";

import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FloatingChatButtonProps {
  onClick: () => void;
  badge?: number;
}

export function FloatingChatButton({ onClick, badge }: FloatingChatButtonProps) {
  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Button
        onClick={onClick}
        className="h-14 w-14 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center p-0"
        size="lg"
      >
        <MessageCircle className="h-6 w-6" />
        {badge && badge > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-[#ef4444] text-xs font-semibold flex items-center justify-center">
            {badge}
          </span>
        )}
      </Button>
    </div>
  );
}

