import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="container mx-auto max-w-5xl px-6 py-12">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <form action={signOut}>
          <Button variant="outline" type="submit">
            Sign out
          </Button>
        </form>
      </header>
      <section className="mt-8 space-y-2">
        <p className="text-muted-foreground text-sm">
          Signed in as <span className="text-foreground font-medium">{user?.email}</span>.
        </p>
        <p className="text-muted-foreground text-sm">
          Pipeline view, deal detail, and email ingestion land in the next phases.
        </p>
      </section>
    </div>
  );
}
