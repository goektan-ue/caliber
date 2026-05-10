import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { formatDate, relativeTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  assigned_to: string | null;
  deal_id: string;
  created_at: string;
  deals:
    | { id: string; name: string; org_id: string }
    | { id: string; name: string; org_id: string }[];
}

export default async function TasksPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();

  // Fetch all open tasks in the org assigned to me, plus my own deals' open tasks.
  const { data: rawTasks } = await supabase
    .from("tasks")
    .select(
      "id, title, description, due_date, completed_at, assigned_to, deal_id, created_at, deals!inner(id, name, org_id)",
    )
    .eq("deals.org_id", membership.org.id)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  const tasks = (rawTasks ?? []) as unknown as TaskRow[];
  const myTasks = tasks.filter((t) => t.assigned_to === membership.user.id);
  const otherTasks = tasks.filter((t) => t.assigned_to !== membership.user.id);

  const open = myTasks.filter((t) => !t.completed_at);
  const done = myTasks.filter((t) => t.completed_at);

  return (
    <div className="container mx-auto max-w-4xl px-8 py-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Tasks</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {open.length} open · {done.length} done · {otherTasks.length} assigned to others
        </p>
      </header>

      <section className="mt-8 space-y-3">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Assigned to you
        </h2>
        {open.length === 0 ? (
          <div className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">
            No open tasks. Nice and tidy.
          </div>
        ) : (
          <div className="space-y-2">
            {open.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </div>
        )}
      </section>

      {otherTasks.length > 0 && (
        <section className="mt-12 space-y-3">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Other tasks in pipeline
          </h2>
          <div className="space-y-2">
            {otherTasks
              .filter((t) => !t.completed_at)
              .slice(0, 30)
              .map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section className="mt-12 space-y-3">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Recently completed
          </h2>
          <div className="space-y-2">
            {done.slice(0, 10).map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TaskCard({ task }: { task: TaskRow }) {
  const completed = Boolean(task.completed_at);
  const deal = Array.isArray(task.deals) ? task.deals[0] : task.deals;

  return (
    <Link
      href={`/deals/${task.deal_id}`}
      className="bg-card hover:border-foreground/30 flex items-start gap-3 rounded-lg border p-4 transition-colors"
    >
      {completed ? (
        <CheckCircle2 className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      ) : (
        <Circle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <div
          className={cn("text-sm font-medium", completed && "text-muted-foreground line-through")}
        >
          {task.title}
        </div>
        {task.description && (
          <div className="text-muted-foreground mt-1 line-clamp-2 text-xs">{task.description}</div>
        )}
        <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 text-xs">
          <span>↗ {deal?.name}</span>
          {task.due_date && <span>Due {formatDate(task.due_date)}</span>}
          {!task.due_date && <span>Created {relativeTime(task.created_at)}</span>}
        </div>
      </div>
    </Link>
  );
}
