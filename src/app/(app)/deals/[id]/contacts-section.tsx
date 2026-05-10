"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Pencil, Plus, Trash2, UserPlus, X } from "lucide-react";

import { addContact, removeContact, updateContact } from "@/lib/actions/contacts";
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
import { CONTACT_ROLES, CONTACT_ROLE_LABEL, type ContactRole } from "@/lib/constants/deal-fields";

const NO_ROLE = "__none__";

interface Contact {
  id: string;
  name: string;
  email: string | null;
  title: string | null;
  linkedin_url: string | null;
  role: ContactRole | null;
}

interface Props {
  dealId: string;
  contacts: Contact[];
}

export function ContactsSection({ dealId, contacts }: Props) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Contacts
        </h2>
        {!adding && !editingId && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <UserPlus className="size-3.5" />
            Add contact
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {contacts.map((c) =>
          editingId === c.id ? (
            <ContactForm
              key={c.id}
              dealId={dealId}
              contact={c}
              onClose={() => setEditingId(null)}
            />
          ) : (
            <ContactRow key={c.id} contact={c} dealId={dealId} onEdit={() => setEditingId(c.id)} />
          ),
        )}

        {adding && <ContactForm dealId={dealId} onClose={() => setAdding(false)} />}

        {!adding && contacts.length === 0 && (
          <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
            No contacts yet. Add the founder, advisor, or anyone else relevant to this deal.
          </div>
        )}
      </div>
    </section>
  );
}

function ContactRow({
  contact,
  dealId,
  onEdit,
}: {
  contact: Contact;
  dealId: string;
  onEdit: () => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleRemove() {
    if (!confirm(`Remove ${contact.name}?`)) return;
    const fd = new FormData();
    fd.set("contact_id", contact.id);
    fd.set("deal_id", dealId);
    startTransition(async () => {
      await removeContact(fd);
    });
  }

  function stop(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
  }

  return (
    <Link
      href={`/contacts/${contact.id}`}
      className="bg-card hover:border-foreground/30 group flex items-start gap-3 rounded-lg border p-4 transition-colors"
    >
      <Avatar name={contact.name} email={contact.email ?? ""} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-medium">{contact.name}</span>
          {contact.role && (
            <span className="text-muted-foreground text-xs">
              · {CONTACT_ROLE_LABEL[contact.role]}
            </span>
          )}
        </div>
        {contact.title && <div className="text-muted-foreground text-xs">{contact.title}</div>}
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs">
          {contact.email && (
            <span
              role="link"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = `mailto:${contact.email}`;
              }}
              className="hover:text-foreground cursor-pointer break-all"
            >
              {contact.email}
            </span>
          )}
          {contact.linkedin_url && (
            <span
              role="link"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open(contact.linkedin_url ?? undefined, "_blank", "noreferrer");
              }}
              className="hover:text-foreground inline-flex cursor-pointer items-center gap-1"
            >
              LinkedIn
              <ExternalLink className="size-3" />
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            onEdit();
          }}
          className="hover:bg-muted rounded p-1.5"
          aria-label="Edit contact"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            stop(e);
            handleRemove();
          }}
          disabled={isPending}
          className="hover:bg-destructive/10 hover:text-destructive rounded p-1.5"
          aria-label="Remove contact"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </Link>
  );
}

function ContactForm({
  dealId,
  contact,
  onClose,
}: {
  dealId: string;
  contact?: Contact;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<string>(contact?.role ?? NO_ROLE);

  function handleSubmit(formData: FormData) {
    formData.set("deal_id", dealId);
    if (contact) formData.set("contact_id", contact.id);
    formData.set("role", role === NO_ROLE ? "" : role);
    startTransition(async () => {
      setError(null);
      const result = contact ? await updateContact(formData) : await addContact(formData);
      if (!result.ok) setError(result.error);
      else onClose();
    });
  }

  return (
    <form action={handleSubmit} className="bg-card space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{contact ? "Edit contact" : "Add contact"}</span>
        <button
          type="button"
          onClick={onClose}
          className="hover:bg-muted rounded p-1"
          aria-label="Close"
          disabled={isPending}
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="contact-name" className="text-xs">
            Name
          </Label>
          <Input
            id="contact-name"
            name="name"
            defaultValue={contact?.name ?? ""}
            placeholder="Jane Founder"
            required
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="contact-role" className="text-xs">
            Role
          </Label>
          <Select value={role} onValueChange={setRole} disabled={isPending}>
            <SelectTrigger id="contact-role">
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
          <Label htmlFor="contact-title" className="text-xs">
            Title
          </Label>
          <Input
            id="contact-title"
            name="title"
            defaultValue={contact?.title ?? ""}
            placeholder="e.g. Co-founder & CEO"
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="contact-email" className="text-xs">
            Email
          </Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            defaultValue={contact?.email ?? ""}
            disabled={isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="contact-linkedin" className="text-xs">
            LinkedIn URL
          </Label>
          <Input
            id="contact-linkedin"
            name="linkedin_url"
            type="url"
            defaultValue={contact?.linkedin_url ?? ""}
            placeholder="https://linkedin.com/in/…"
            disabled={isPending}
          />
        </div>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            "Saving…"
          ) : contact ? (
            "Save"
          ) : (
            <>
              <Plus className="size-3.5" />
              Add contact
            </>
          )}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
