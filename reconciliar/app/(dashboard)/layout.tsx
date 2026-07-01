import {
  OrganizationSwitcher,
  UserButton,
} from "@clerk/nextjs";
import Link from "next/link";
import { Zap, LayoutDashboard, BarChart3 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-strong shadow-brand-sm">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-bold">MapleSync</span>
            </Link>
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
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LayoutDashboard className="h-4 w-4" />
              Workspaces
            </Link>
            <Link
              href="/dashboard/analytics"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
      <nav className="sticky top-16 z-40 flex items-center gap-2 border-b border-border/50 bg-background/80 px-4 py-2 backdrop-blur-xl md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted"
        >
          <LayoutDashboard className="h-4 w-4" />
          Workspaces
        </Link>
        <Link
          href="/dashboard/analytics"
          className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted"
        >
          <BarChart3 className="h-4 w-4" />
          Analytics
        </Link>
      </nav>
      
      <main className="mx-auto max-w-content px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
