import Link from "next/link";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-mercury-paper px-6 py-section-sm">
      <Link
        href="/"
        className="text-sm font-bold uppercase tracking-wide text-mercury-ink"
      >
        Maple<span className="text-mercury-muted">Sync</span>
      </Link>
      <SignUp afterSignUpUrl="/dashboard" />
    </div>
  );
}
