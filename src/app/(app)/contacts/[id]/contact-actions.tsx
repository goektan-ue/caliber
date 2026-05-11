"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, X } from "lucide-react";

import { removeContact, updateContact } from "@/lib/actions/contacts";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CONTACT_ROLES, type ContactRole } from "@/lib/constants/deal-fields";

interface Props {
  contact: {
    id: string;
    deal_id: string | null;
    name: string;
    email: string | null;
    title: string | null;
    linkedin_url: string | null;
    role: ContactRole | null;
  };
}

const NO_ROLE = "__none__";

export function ContactActions({ contact }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<string>(contact.role ?? NO_ROLE);

  function handleEdit(formData: FormData) {
    formData.set("contact_id", contact.id);
    if (contact.deal_id) formData.set("deal_id", contact.deal_id);
    formData.set("role", role === NO_ROLE ? "" : role);
    startTransition(async () => {
      setError(null);
      const result = await updateContact(formData);
      if (!result.ok) setError(result.error);
      else {
        setEditing(false);
        router.refresh();
      }
    });
  }

  function handleDelete() {
    if (!confirm(`Delete contact "${contact.name}"? This cannot be undone.`)) return;
    const fd = new FormData();
    fd.set("contact_id", contact.id);
    if (contact.deal_id) fd.set("deal_id", contact.deal_id);
    startTransition(async () => {
      await removeContact(fd);
      router.push("/contacts");
    });
  }

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={isPending}>
          <Pencil className="size-3.5" />
          Edit
        </Button>
        <Button variant="outline" size="sm" onClick={handleDelete} disabled={isPending}>
          <Trash2 className="size-3.5" />
          Delete
        </Button>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit contact</DialogTitle>
            <DialogDescription>
              Updates apply across every deal this contact is linked to.
            </DialogDescription>
          </DialogHeader>
          <form action={handleEdit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-name" className="text-xs">
                  Name
                </Label>
                <Input
                  id="edit-name"
                  name="name"
                  defaultValue={contact.name}
                  required
                  disabled={isPending}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-role" className="text-xs">
                  Role
                </Label>
                <Select value={role} onValueChange={setRole} disabled={isPending}>
                  <SelectTrigger id="edit-role">
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_ROLE}>—</SelectItem>
                    {CONTACT_ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="edit-title" className="text-xs">
                  Title
                </Label>
                <Input
                  id="edit-title"
                  name="title"
                  defaultValue={contact.title ?? ""}
                  disabled={isPending}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-email" className="text-xs">
                  Email
                </Label>
                <Input
                  id="edit-email"
                  name="email"
                  type="email"
                  defaultValue={contact.email ?? ""}
                  disabled={isPending}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-linkedin" className="text-xs">
                  LinkedIn URL
                </Label>
                <Input
                  id="edit-linkedin"
                  name="linkedin_url"
                  type="url"
                  defaultValue={contact.linkedin_url ?? ""}
                  disabled={isPending}
                />
              </div>
            </div>
            {error && <p className="text-destructive text-xs">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditing(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
