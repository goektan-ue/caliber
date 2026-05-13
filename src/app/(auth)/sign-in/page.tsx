"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";

import { signInWithGoogle, signInWithPassword } from "@/lib/actions/auth";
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

  function handleGoogle() {
    startTransition(async () => {
      setError(null);
      const result = await signInWithGoogle();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      window.location.href = result.data.url;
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
          <CardDescription>Continue with Google or use your email.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="outline"
            className="mb-4 w-full justify-center"
            onClick={handleGoogle}
            disabled={isPending}
          >
            <GoogleLogo />
            Continue with Google
          </Button>

          <div className="mb-4 flex items-center gap-3">
            <span className="bg-border h-px flex-1" />
            <span className="text-muted-foreground text-xs">or with email</span>
            <span className="bg-border h-px flex-1" />
          </div>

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

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.07 5.07 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.2 1.65l3.15-3.15C17.45 2.05 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}
