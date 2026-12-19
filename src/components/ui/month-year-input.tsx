"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const selectClass =
  "h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-3 text-base text-ink focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none sm:text-[15px] disabled:bg-canvas disabled:text-subtle";

/**
 * Month + year as two dropdowns. Used instead of <input type="month">, which
 * Safari and Firefox on desktop show as a plain text box. Submits "YYYY-MM"
 * (or "" when either part is empty) under `name`.
 */
export function MonthYearInput({
  label,
  name,
  defaultValue,
  disabled,
}: {
  label: string;
  name: string;
  defaultValue?: string | null; // "YYYY-MM" or "YYYY-MM-DD"
  disabled?: boolean;
}) {
  const id = useId();
  const [y0, m0] = (defaultValue ?? "").split("-");
  const [month, setMonth] = useState(m0 ?? "");
  const [year, setYear] = useState(y0 ?? "");

  const thisYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = thisYear + 5; y >= 1950; y--) years.push(y);

  // One part without the other is sent as-is, so the server can ask for both.
  const value = month || year ? `${year}-${month}` : "";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-m`} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      <div className="flex gap-2">
        <select
          id={`${id}-m`}
          aria-label={`${label} month`}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          disabled={disabled}
          className={cn(selectClass)}
        >
          <option value="">Month</option>
          {MONTHS.map((m, i) => {
            const v = String(i + 1).padStart(2, "0");
            return (
              <option key={v} value={v}>
                {m}
              </option>
            );
          })}
        </select>
        <select
          aria-label={`${label} year`}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          disabled={disabled}
          className={cn(selectClass)}
        >
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      </div>
      <input type="hidden" name={name} value={value} disabled={disabled} />
    </div>
  );
}
