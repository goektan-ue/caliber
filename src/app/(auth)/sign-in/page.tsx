"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";

import { signInWithPassword } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SignInPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setError(null);
      const result = await signInWithPassword(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.push("/dashboard");
      }
    });
  }

  return (
    <div className="w-full max-w-md space-y-4">
      <Link
        href="/demo"
        className="group bg-card hover:border-foreground/40 hover:bg-muted/40 relative flex items-center justify-between gap-3 rounded-lg border p-4 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="bg-foreground text-background flex size-9 shrink-0 items-center justify-center rounded-md">
            <Sparkles className="size-4" />
          </div>
          <div>
            <div className="text-sm font-semibold">Try the demo</div>
            <div className="text-muted-foreground text-xs">
              Click through a live pipeline — no sign-up needed.
            </div>
          </div>
        </div>
        <ArrowRight className="text-muted-foreground group-hover:text-foreground size-4 transition-colors" />
      </Link>

      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs tracking-wider uppercase">Or sign in</span>
        <span className="bg-border h-px flex-1" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Sign in to Caliber</CardTitle>
          <CardDescription>Enter your email and password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@firm.com"
                required
                autoComplete="email"
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                disabled={isPending}
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Signing in…" : "Sign in"}
            </Button>
            <Link
              href="/forgot-password"
              className="text-muted-foreground hover:text-foreground block text-center text-xs"
            >
              Forgot your password?
            </Link>
          </form>
        </CardContent>
        <CardFooter className="text-muted-foreground text-sm">
          <span>
            New here?{" "}
            <Link href="/sign-up" className="text-foreground font-medium hover:underline">
              Create an account
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
