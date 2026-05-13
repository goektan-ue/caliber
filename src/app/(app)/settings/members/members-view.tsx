"use client";

import { useState, useTransition } from "react";

import { createInvite, forgetUser, removeMember, revokeInvite } from "@/lib/actions/invites";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Member {
  id: string;
  userId: string;
  email: string;
  displayName: string | null;
  role: "admin" | "member";
  createdAt: string;
}

interface Invite {
  id: string;
  email: string;
  role: "admin" | "member";
  createdAt: string;
  expiresAt: string;
}

interface Props {
  orgId: string;
  currentUserId: string;
  isAdmin: boolean;
  members: Member[];
  invites: Invite[];
}

export function MembersView({ orgId, currentUserId, isAdmin, members, invites }: Props) {
  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-lg font-semibold">Members</h2>
        <p className="text-muted-foreground text-sm">
          {isAdmin
            ? "Invite teammates by email. They'll get a link to set a password and join."
            : "People who can see and work on your firm's deals."}
        </p>
      </div>

      {isAdmin && <InviteForm orgId={orgId} />}

      <section className="space-y-3">
        <h3 className="text-sm font-semibold">Active members ({members.length})</h3>
        <div className="divide-y rounded-lg border">
          {members.map((m) => (
            <MemberRow
              key={m.id}
              orgId={orgId}
              member={m}
              isSelf={m.userId === currentUserId}
              canRemove={isAdmin && m.userId !== currentUserId}
            />
          ))}
        </div>
      </section>

      {invites.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Pending invites ({invites.length})</h3>
          <div className="divide-y rounded-lg border">
            {invites.map((invite) => (
              <InviteRow key={invite.id} invite={invite} canRevoke={isAdmin} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function InviteForm({ orgId }: { orgId: string }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<string>("member");

  function handleSubmit(formData: FormData) {
    formData.set("org_id", orgId);
    formData.set("role", role);
    startTransition(async () => {
      setStatus("idle");
      setError(null);
      const result = await createInvite(formData);
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
      } else {
        setStatus("sent");
      }
    });
  }

  return (
    <form action={handleSubmit} className="bg-card rounded-lg border p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
        <div className="space-y-1">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            placeholder="teammate@firm.com"
            required
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="invite-role">Role</Label>
          <Select value={role} onValueChange={setRole} disabled={isPending}>
            <SelectTrigger id="invite-role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Sending…" : "Send invite"}
          </Button>
        </div>
      </div>
      {error && <p className="text-destructive mt-3 text-sm">{error}</p>}
      {status === "sent" && (
        <p className="mt-3 text-sm text-emerald-600">Invite sent. They have 14 days to accept.</p>
      )}
    </form>
  );
}

function MemberRow({
  orgId,
  member,
  isSelf,
  canRemove,
}: {
  orgId: string;
  member: Member;
  isSelf: boolean;
  canRemove: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  function handleRemove() {
    if (!confirm(`Remove ${member.email} from the org?`)) return;
    const formData = new FormData();
    formData.set("member_id", member.id);
    startTransition(async () => {
      await removeMember(formData);
    });
  }

  function handleForget() {
    if (
      !confirm(
        `Permanently anonymise ${member.email}'s authored content (comments, deals, files) and remove them from the org? This is irreversible. Use for GDPR erasure requests.`,
      )
    )
      return;
    const formData = new FormData();
    formData.set("org_id", orgId);
    formData.set("user_id", member.userId);
    startTransition(async () => {
      await forgetUser(formData);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={member.displayName} email={member.email} size="md" />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">
            {member.displayName ?? member.email}
            {isSelf && <span className="text-muted-foreground ml-2 text-xs">(you)</span>}
          </div>
          <div className="text-muted-foreground truncate text-xs">{member.email}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground text-xs capitalize">{member.role}</span>
        {canRemove && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              disabled={isPending}
            >
              Remove
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleForget}
              disabled={isPending}
              className="text-destructive hover:text-destructive"
              title="GDPR Art. 17 erasure — anonymises authored content and removes the member"
            >
              Forget
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function InviteRow({ invite, canRevoke }: { invite: Invite; canRevoke: boolean }) {
  const [isPending, startTransition] = useTransition();

  function handleRevoke() {
    const formData = new FormData();
    formData.set("invite_id", invite.id);
    startTransition(async () => {
      await revokeInvite(formData);
    });
  }

  const expiresIn = Math.max(
    0,
    Math.ceil((new Date(invite.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={null} email={invite.email} size="md" />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{invite.email}</div>
          <div className="text-muted-foreground truncate text-xs">
            Expires in {expiresIn} {expiresIn === 1 ? "day" : "days"}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground text-xs capitalize">{invite.role}</span>
        {canRevoke && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRevoke}
            disabled={isPending}
          >
            Revoke
          </Button>
        )}
      </div>
    </div>
  );
}
