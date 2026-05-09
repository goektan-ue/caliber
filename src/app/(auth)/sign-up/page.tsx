"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { signUpWithPassword } from "@/lib/actions/auth";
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

export default function SignUpPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setError(null);
      const result = await signUpWithPassword(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.data.requiresConfirmation) {
        setConfirmationSent(true);
      } else {
        router.push("/onboarding");
      }
    });
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Create your Caliber account</CardTitle>
          <CardDescription>
            One account per person. You&apos;ll set up your firm in the next step.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirmationSent ? (
            <div className="space-y-3 text-sm">
              <p className="text-foreground">Check your inbox.</p>
              <p className="text-muted-foreground">
                We sent a confirmation link. Click it to verify your email, then you&apos;ll land on
                the firm setup page.
              </p>
            </div>
          ) : (
            <form action={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="display_name">Your name</Label>
                <Input
                  id="display_name"
                  name="display_name"
                  type="text"
                  placeholder="Jane Founder"
                  autoComplete="name"
                  disabled={isPending}
                />
              </div>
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
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={isPending}
                />
              </div>
              {error && <p className="text-destructive text-sm">{error}</p>}
              <Button type="submit" disabled={isPending} className="w-full">
                {isPending ? "Creating account…" : "Create account"}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="text-muted-foreground text-sm">
          <span>
            Already have an account?{" "}
            <Link href="/sign-in" className="text-foreground font-medium hover:underline">
              Sign in
            </Link>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
