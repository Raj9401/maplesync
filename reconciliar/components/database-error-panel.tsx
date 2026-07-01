import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function DatabaseErrorPanel({ message }: { message: string }) {
  const isAuthError = message.toLowerCase().includes("password authentication");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Database connection required</p>
      </div>
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">
            Cannot connect to the database
          </CardTitle>
          <CardDescription>
            MapleSync could not reach your Neon PostgreSQL database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {isAuthError ? (
            <>
              <p>
                The password in <code className="text-xs">DATABASE_URL</code>{" "}
                is incorrect or expired. Neon passwords are unique per project —
                make sure the host and password come from the same project.
              </p>
              <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
                <li>
                  Open{" "}
                  <a
                    href="https://console.neon.tech"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    console.neon.tech
                  </a>{" "}
                  → your project → <strong>Connect</strong>
                </li>
                <li>
                  Copy the <strong>Pooled connection</strong> string (host ends
                  in <code className="text-xs">-pooler</code>)
                </li>
                <li>
                  Paste it as <code className="text-xs">DATABASE_URL</code> in{" "}
                  <code className="text-xs">reconciliar/.env</code>
                </li>
                <li>
                  Run{" "}
                  <code className="text-xs">node scripts/test-db.mjs</code> then{" "}
                  <code className="text-xs">npm run db:push</code>
                </li>
                <li>Restart the dev server</li>
              </ol>
            </>
          ) : (
            <p className="text-muted-foreground">{message}</p>
          )}
          <Link href="/">
            <Button variant="outline">Back to home</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
