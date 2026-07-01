import Link from "next/link";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-mercury-paper px-6 py-section-sm">
      <Link
        href="/"
        className="text-sm font-bold uppercase tracking-wide text-mercury-ink"
      >
        Maple<span className="text-mercury-muted">Sync</span>
      </Link>
      <SignIn afterSignInUrl="/dashboard" />
    </div>
  );
}
