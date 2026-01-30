import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg",
          "border border-[rgba(255,255,255,0.1)] bg-[#111113]",
          "px-3 py-2 text-sm text-[#fafafa]",
          "font-mono placeholder:text-[#71717a] placeholder:font-sans",
          "focus:outline-none focus:border-[rgba(245,158,11,0.5)] focus:ring-1 focus:ring-[rgba(245,158,11,0.2)]",
          "transition-all duration-200",
          "disabled:cursor-not-allowed disabled:opacity-40",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
