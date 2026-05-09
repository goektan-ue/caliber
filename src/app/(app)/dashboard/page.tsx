import { getCurrentMembership } from "@/lib/data/membership";

export default async function DashboardPage() {
  const membership = await getCurrentMembership();

  return (
    <div className="container mx-auto max-w-5xl px-8 py-12">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Welcome to Caliber</h1>
        <p className="text-muted-foreground mt-2">
          {membership?.displayName
            ? `Hey ${membership.displayName.split(" ")[0]}, your firm is set up.`
            : "Your firm is set up."}{" "}
          Pipeline view, deal detail, and email ingestion are wired up next.
        </p>
      </header>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="bg-card rounded-lg border p-6">
          <div className="text-muted-foreground text-sm">Organization</div>
          <div className="mt-1 text-xl font-medium">{membership?.org.name}</div>
          {membership?.org.description && (
            <p className="text-muted-foreground mt-2 text-sm">{membership.org.description}</p>
          )}
        </div>
        <div className="bg-card rounded-lg border p-6">
          <div className="text-muted-foreground text-sm">Your role</div>
          <div className="mt-1 text-xl font-medium capitalize">{membership?.role}</div>
          <p className="text-muted-foreground mt-2 text-sm">
            {membership?.role === "admin"
              ? "You can invite teammates from Settings → Members."
              : "Reach out to an admin to change roles."}
          </p>
        </div>
      </section>
    </div>
  );
}
