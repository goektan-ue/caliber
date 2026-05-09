"use client";

import { useState, useTransition } from "react";

import { updateProfile, updatePassword } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  memberId: string;
  email: string;
  displayName: string | null;
}

export function ProfileForms({ memberId, email, displayName }: Props) {
  return (
    <div className="space-y-12">
      <DisplayNameForm memberId={memberId} email={email} initialName={displayName} />
      <PasswordForm />
    </div>
  );
}

function DisplayNameForm({
  memberId,
  email,
  initialName,
}: {
  memberId: string;
  email: string;
  initialName: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    formData.set("member_id", memberId);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await updateProfile(formData);
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      } else {
        setStatus("saved");
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Profile</h2>
        <p className="text-muted-foreground text-sm">
          How you appear to teammates in deal comments and assignments.
        </p>
      </div>
      <div className="space-y-2">
        <Label>Email</Label>
        <Input value={email} disabled />
        <p className="text-muted-foreground text-xs">
          Email is locked for V1 — talk to support if you need to change it.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="display_name">Display name</Label>
        <Input
          id="display_name"
          name="display_name"
          defaultValue={initialName ?? ""}
          placeholder="Jane Founder"
          disabled={isPending}
        />
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      {status === "saved" && <p className="text-sm text-green-600">Saved.</p>}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await updatePassword(formData);
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      } else {
        setStatus("saved");
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Password</h2>
        <p className="text-muted-foreground text-sm">
          Set or change the password used for password sign-in.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          disabled={isPending}
          required
        />
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      {status === "saved" && <p className="text-sm text-green-600">Password updated.</p>}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Update password"}
      </Button>
    </form>
  );
}
