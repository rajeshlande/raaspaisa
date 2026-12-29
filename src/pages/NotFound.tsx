import { Link } from "react-router";
import { Button } from "@/components/ui";

export function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-start justify-center gap-md p-md">
      <p className="text-[12px] font-medium uppercase tracking-caps text-secondary">404</p>
      <h1>This page isn't here</h1>
      <p className="text-[16px] text-secondary">
        The link may be old, or the page moved. Head back to your dashboard.
      </p>
      <Link to="/">
        <Button>Go to dashboard</Button>
      </Link>
    </main>
  );
}
