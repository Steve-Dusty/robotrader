import * as React from "react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, ...props }, ref) => {
    return (
      <div className="relative inline-block">
        <input
          type="checkbox"
          className="sr-only peer"
          checked={checked}
          ref={ref}
          {...props}
        />
        <div
          className={cn(
            "w-11 h-6 rounded-full transition-all duration-200 cursor-pointer",
            "peer-checked:bg-[#f59e0b] peer-checked:shadow-[0_0_12px_rgba(245,158,11,0.3)]",
            "bg-[#27272a] border border-[rgba(255,255,255,0.1)]",
            "peer-focus:ring-2 peer-focus:ring-[rgba(245,158,11,0.3)]",
            className
          )}
        >
          <div
            className={cn(
              "absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-all duration-200",
              "bg-[#fafafa] shadow-sm",
              checked ? "translate-x-5" : "translate-x-0"
            )}
          />
        </div>
      </div>
    );
  }
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
