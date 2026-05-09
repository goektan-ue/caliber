import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string | null;
  email?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-7 text-xs",
  md: "size-9 text-sm",
  lg: "size-12 text-base",
};

/**
 * Initial-based avatar. Falls back to the local part of the email if no name
 * is set. We deliberately don't pull a Gravatar — the moment a real avatar
 * picture lands, this component picks it up via a future `imageUrl` prop.
 */
export function Avatar({ name, email, size = "md", className }: AvatarProps) {
  const initials = getInitials(name, email);

  return (
    <div
      className={cn(
        "bg-secondary text-secondary-foreground flex shrink-0 items-center justify-center rounded-full font-medium select-none",
        SIZE_CLASSES[size],
        className,
      )}
      aria-hidden
    >
      {initials}
    </div>
  );
}

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email) {
    const local = email.split("@")[0] ?? "";
    return local.slice(0, 2).toUpperCase();
  }
  return "??";
}
