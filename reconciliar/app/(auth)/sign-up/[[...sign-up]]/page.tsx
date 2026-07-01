import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { Leaf } from "lucide-react";

export default function SignUpPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-10 overflow-hidden bg-background px-6 py-16">
      <div className="grain pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-40 -right-20 h-[500px] w-[500px] rounded-full bg-accent/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 h-[500px] w-[500px] rounded-full bg-brand/10 blur-[130px]" />

      <Link
        href="/"
        data-testid="signup-logo"
        className="relative z-10 flex items-center gap-2.5"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
          <Leaf className="h-4 w-4 text-accent" />
        </div>
        <span className="font-serif-display text-2xl font-medium tracking-tight">
          MapleSync
        </span>
      </Link>

      <div className="relative z-10 flex flex-col items-center gap-2 text-center">
        <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
          Free · No credit card
        </span>
        <h1 className="font-serif-display text-3xl font-light tracking-tight md:text-4xl">
          Start reconciling in <span className="italic text-accent">two minutes.</span>
        </h1>
      </div>

      <div className="relative z-10">
        <SignUp afterSignUpUrl="/dashboard" />
      </div>
    </div>
  );
}
