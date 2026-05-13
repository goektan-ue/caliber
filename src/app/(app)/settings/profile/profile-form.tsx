"use client";

import { useState, useTransition } from "react";
import { Download } from "lucide-react";

import { exportMyData, updateProfile, updatePassword } from "@/lib/actions/profile";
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
      <DataExportSection />
    </div>
  );
}

function DataExportSection() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleExport() {
    startTransition(async () => {
      setError(null);
      const result = await exportMyData();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const blob = new Blob([result.data.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `caliber-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="text-muted-foreground text-sm">
          Under GDPR Art. 20 you have the right to a copy of everything you have authored in this
          firm. Downloads a JSON file with your profile, deals you own, comments, and uploaded
          files.
        </p>
      </div>
      <Button type="button" variant="outline" onClick={handleExport} disabled={isPending}>
        <Download className="size-4" />
        {isPending ? "Preparing…" : "Download my data"}
      </Button>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </section>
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
