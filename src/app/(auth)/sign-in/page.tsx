"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { signInWithMagicLink, signInWithPassword } from "@/lib/actions/auth";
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

type Mode = "password" | "magic-link";

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("password");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  function handlePasswordSubmit(formData: FormData) {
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

  function handleMagicLinkSubmit(formData: FormData) {
    startTransition(async () => {
      setError(null);
      setMagicLinkSent(false);
      const result = await signInWithMagicLink(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        setMagicLinkSent(true);
      }
    });
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Sign in to Caliber</CardTitle>
          <CardDescription>
            {mode === "password"
              ? "Enter your email and password."
              : "We'll email you a one-time link."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {magicLinkSent ? (
            <div className="space-y-3 text-sm">
              <p className="text-foreground">Check your inbox.</p>
              <p className="text-muted-foreground">
                The link expires in an hour. Try the spam folder if it doesn&apos;t arrive in a
                couple of minutes.
              </p>
              <Button variant="outline" className="w-full" onClick={() => setMagicLinkSent(false)}>
                Use a different email
              </Button>
            </div>
          ) : mode === "password" ? (
            <form action={handlePasswordSubmit} className="space-y-4">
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
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setMode("magic-link");
                  setError(null);
                }}
                disabled={isPending}
              >
                Email me a magic link instead
              </Button>
            </form>
          ) : (
            <form action={handleMagicLinkSubmit} className="space-y-4">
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
              {error && <p className="text-destructive text-sm">{error}</p>}
              <Button type="submit" disabled={isPending} className="w-full">
                {isPending ? "Sending…" : "Send magic link"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setMode("password");
                  setError(null);
                }}
                disabled={isPending}
              >
                Use password instead
              </Button>
            </form>
          )}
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
