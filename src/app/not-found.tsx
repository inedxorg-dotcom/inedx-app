import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="flex max-w-md flex-col items-start gap-4">
        <Logo height={26} />
        <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
        <p className="text-[15px] text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link href="/" className="h-11 rounded-lg bg-brand px-4 text-[15px] font-semibold leading-[44px] text-white hover:bg-brand-hover">
          Go to InEdX
        </Link>
      </div>
    </main>
  );
}
