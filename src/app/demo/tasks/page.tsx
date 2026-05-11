import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";

import { DEMO_DEALS, DEMO_USER, getAllDemoTasks } from "@/lib/demo/data";
import { formatDate, relativeTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

export default function DemoTasksPage() {
  const tasks = getAllDemoTasks();
  const dealById = new Map(DEMO_DEALS.map((d) => [d.id, d]));

  const myTasks = tasks.filter((t) => t.assigned_to === DEMO_USER.id);
  const otherTasks = tasks.filter((t) => t.assigned_to !== DEMO_USER.id);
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
              <TaskCard key={t.id} task={t} dealName={dealById.get(t.deal_id)?.name ?? ""} />
            ))}
          </div>
        )}
      </section>

      {otherTasks.filter((t) => !t.completed_at).length > 0 && (
        <section className="mt-12 space-y-3">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            Other tasks in pipeline
          </h2>
          <div className="space-y-2">
            {otherTasks
              .filter((t) => !t.completed_at)
              .map((t) => (
                <TaskCard key={t.id} task={t} dealName={dealById.get(t.deal_id)?.name ?? ""} />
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
            {done.map((t) => (
              <TaskCard key={t.id} task={t} dealName={dealById.get(t.deal_id)?.name ?? ""} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TaskCard({
  task,
  dealName,
}: {
  task: ReturnType<typeof getAllDemoTasks>[number];
  dealName: string;
}) {
  const completed = Boolean(task.completed_at);
  return (
    <Link
      href={`/demo/deals/${task.deal_id}`}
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
          <span>↗ {dealName}</span>
          {task.due_date && <span>Due {formatDate(task.due_date)}</span>}
        </div>
      </div>
    </Link>
  );
}
