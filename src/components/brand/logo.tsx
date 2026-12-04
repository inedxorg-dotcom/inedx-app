import Image from "next/image";
import { cn } from "@/lib/cn";

/** Full InEdX logo (iX mark + wordmark). Source image is 1375 × 356. */
export function Logo({ height = 28, className }: { height?: number; className?: string }) {
  return (
    <Image
      src="/brand/inedx-logo.png"
      alt="InEdX"
      width={Math.round((height * 1375) / 356)}
      height={height}
      priority
      className={cn("h-auto select-none", className)}
    />
  );
}

/** The iX mark alone. Source image is 460 × 356. */
export function LogoMark({ height = 28, className }: { height?: number; className?: string }) {
  return (
    <Image
      src="/brand/inedx-mark.png"
      alt="InEdX"
      width={Math.round((height * 460) / 356)}
      height={height}
      className={cn("h-auto select-none", className)}
    />
  );
}
