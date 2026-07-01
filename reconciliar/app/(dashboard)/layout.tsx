import {
  OrganizationSwitcher,
  UserButton,
} from "@clerk/nextjs";
import Link from "next/link";
import { Leaf, LayoutDashboard, BarChart3 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-background">
      <div className="grain pointer-events-none fixed inset-0" aria-hidden />

      <header
        data-testid="dashboard-header"
        className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-20 max-w-content items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="group flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background transition-transform group-hover:rotate-12">
                <Leaf className="h-4 w-4 text-accent" />
              </div>
              <span className="font-serif-display text-xl font-medium tracking-tight">
                MapleSync
              </span>
            </Link>
            <span className="hidden h-6 w-px bg-border md:block" />
            <OrganizationSwitcher
              hidePersonal
              afterCreateOrganizationUrl="/dashboard"
              afterSelectOrganizationUrl="/dashboard"
              appearance={{
                elements: {
                  rootBox: "flex items-center",
                },
              }}
            />
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/dashboard"
              data-testid="nav-workspaces"
              className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
            >
              <LayoutDashboard className="h-4 w-4" />
              Workspaces
            </Link>
            <Link
              href="/dashboard/analytics"
              data-testid="nav-analytics"
              className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
            >
              <BarChart3 className="h-4 w-4" />
              Analytics
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </header>

      {/* Mobile nav */}
      <nav className="sticky top-20 z-40 flex items-center gap-2 border-b border-border/50 bg-background/80 px-4 py-2 backdrop-blur-xl md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-foreground/70 hover:bg-muted"
        >
          <LayoutDashboard className="h-4 w-4" />
          Workspaces
        </Link>
        <Link
          href="/dashboard/analytics"
          className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-foreground/70 hover:bg-muted"
        >
          <BarChart3 className="h-4 w-4" />
          Analytics
        </Link>
      </nav>

      <main className="relative mx-auto max-w-content px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
