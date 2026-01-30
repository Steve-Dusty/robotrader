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
            "peer-checked:bg-gradient-to-r peer-checked:from-emerald-500 peer-checked:to-emerald-600 peer-checked:shadow-lg peer-checked:shadow-emerald-500/30",
            "bg-slate-700 border border-slate-600",
            "peer-focus:ring-2 peer-focus:ring-emerald-500/50",
            className
          )}
        >
          <div
            className={cn(
              "absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-all duration-200",
              "bg-white shadow-md",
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

