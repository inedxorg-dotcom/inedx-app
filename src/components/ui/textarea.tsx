"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

export function Textarea({
  label,
  hint,
  maxLength,
  defaultValue,
  className,
  ...props
}: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "defaultValue"> & { label: string; hint?: string; defaultValue?: string | null }) {
  const id = useId();
  const [count, setCount] = useState(String(defaultValue ?? "").length);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      <textarea
        id={id}
        maxLength={maxLength}
        defaultValue={defaultValue ?? ""}
        onChange={(e) => setCount(e.target.value.length)}
        className={cn(
          "min-h-28 rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-base leading-relaxed sm:text-[15px] text-ink placeholder:text-subtle",
          "focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10",
          className,
        )}
        {...props}
      />
      <div className="flex justify-between gap-3 text-sm text-muted">
        <span>{hint}</span>
        {maxLength && (
          <span className="tabular-nums">
            {count}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
