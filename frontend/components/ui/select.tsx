"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        className={cn(
          "flex h-10 w-full rounded-lg",
          "border border-[rgba(255,255,255,0.1)] bg-[#111113]",
          "px-3 py-2 text-sm text-[#fafafa]",
          "focus:outline-none focus:border-[rgba(245,158,11,0.5)] focus:ring-1 focus:ring-[rgba(245,158,11,0.2)]",
          "transition-all duration-200",
          "disabled:cursor-not-allowed disabled:opacity-40",
          "cursor-pointer",
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export { Select };
