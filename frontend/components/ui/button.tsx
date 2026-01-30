import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        className={cn(
          // Base styles
          "inline-flex items-center justify-center font-medium transition-all duration-200 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b]",
          "disabled:pointer-events-none disabled:opacity-40",
          "active:scale-[0.98]",

          // Variants
          variant === "default" && [
            "bg-[#f59e0b] text-[#09090b] font-semibold",
            "hover:bg-[#fbbf24]",
            "shadow-[0_0_20px_rgba(245,158,11,0.3)]",
            "hover:shadow-[0_0_30px_rgba(245,158,11,0.4)]",
          ],
          variant === "secondary" && [
            "bg-[#18181b] text-[#fafafa] border border-[rgba(255,255,255,0.1)]",
            "hover:bg-[#27272a] hover:border-[rgba(255,255,255,0.2)]",
          ],
          variant === "outline" && [
            "bg-transparent border border-[rgba(255,255,255,0.15)] text-[#fafafa]",
            "hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.25)]",
          ],
          variant === "ghost" && [
            "bg-transparent text-[#a1a1aa]",
            "hover:bg-[rgba(255,255,255,0.05)] hover:text-[#fafafa]",
          ],

          // Sizes
          size === "default" && "h-10 px-5 text-sm rounded-lg",
          size === "sm" && "h-8 px-3 text-xs rounded-md",
          size === "lg" && "h-12 px-8 text-base rounded-lg",
          size === "icon" && "h-10 w-10 rounded-lg",

          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
