"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SliderProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  min?: number;
  max?: number;
  step?: number;
}

const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ className, min = 0, max = 100, step = 1, value, onChange, ...props }, ref) => {
    const [internalValue, setInternalValue] = React.useState(
      value ?? min
    );
    const currentValue = value !== undefined ? value : internalValue;

    React.useEffect(() => {
      if (value !== undefined) {
        setInternalValue(value);
      }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = Number(e.target.value);
      setInternalValue(newValue);
      onChange?.(e);
    };

    const percentage = ((Number(currentValue) - min) / (max - min)) * 100;

    return (
      <div className={cn("relative flex w-full items-center", className)}>
        <input
          type="range"
          ref={ref}
          min={min}
          max={max}
          step={step}
          value={currentValue}
          onChange={handleChange}
          className="sr-only"
          {...props}
        />
        <div className="relative h-1.5 w-full rounded-full bg-slate-800">
          <div
            className="absolute h-1.5 rounded-full bg-blue-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div
          className="absolute h-3 w-3 rounded-full bg-blue-500 transition-all"
          style={{ left: `calc(${percentage}% - 6px)` }}
        />
      </div>
    );
  }
);
Slider.displayName = "Slider";

export { Slider };

