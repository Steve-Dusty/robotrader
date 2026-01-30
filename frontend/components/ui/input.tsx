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
          "flex h-9 w-full rounded border border-[#2a2a2a] bg-[#0a0a0a] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#6b7280] focus:outline-none focus:ring-1 focus:ring-[#2563eb] focus:border-[#2563eb] disabled:cursor-not-allowed disabled:opacity-40",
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

