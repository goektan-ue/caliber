"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { completeWelcome } from "@/lib/actions/welcome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  email: string;
  orgName: string | null;
  currentDisplayName: string | null;
}

export function WelcomeForm({ email, orgName, currentDisplayName }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setError(null);
      const result = await completeWelcome(formData);
      if (!result.ok) {
        setError(result.error);
      } else {
        router.push("/dashboard");
      }
    });
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">
          {orgName ? `Welcome to ${orgName}` : "Welcome to Caliber"}
        </CardTitle>
        <CardDescription>
          Set a password to finish setup. You&apos;ll use this to sign in from now on.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={email} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="display_name">Your name</Label>
            <Input
              id="display_name"
              name="display_name"
              type="text"
              defaultValue={currentDisplayName ?? ""}
              placeholder="Jane Founder"
              autoComplete="name"
              disabled={isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={8}
              required
              autoComplete="new-password"
              disabled={isPending}
              placeholder="At least 8 characters"
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Saving…" : "Finish setup"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
