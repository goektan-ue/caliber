import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <div className="max-w-xl space-y-6 text-center">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Caliber</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          AI-first dealflow management for VCs and PE firms. Forward a pitch, get a deal in your
          pipeline with files, the email archived, and a two-paragraph assessment ready to read.
        </p>
        <div className="flex justify-center">
          <Button asChild size="lg">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
        <p className="text-muted-foreground/70 text-sm">Pre-MVP — under active construction.</p>
      </div>
    </main>
  );
}
