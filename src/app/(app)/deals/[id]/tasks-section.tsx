"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Circle, Plus, Trash2, X } from "lucide-react";

import { createTask, deleteTask, toggleTaskCompletion } from "@/lib/actions/tasks";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/utils/date";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed_at: string | null;
  assigned_to: string | null;
}

interface OrgUser {
  userId: string;
  email: string;
  displayName: string | null;
}

interface Props {
  dealId: string;
  tasks: Task[];
  orgUsers: OrgUser[];
}

const UNASSIGNED = "__unassigned__";

export function TasksSection({ dealId, tasks, orgUsers }: Props) {
  const [adding, setAdding] = useState(false);

  const open = tasks.filter((t) => !t.completed_at);
  const done = tasks.filter((t) => t.completed_at);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Tasks
        </h2>
        {!adding && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus className="size-3.5" />
            Add task
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {adding && (
          <NewTaskForm dealId={dealId} orgUsers={orgUsers} onClose={() => setAdding(false)} />
        )}
        {open.map((task) => (
          <TaskRow key={task.id} task={task} orgUsers={orgUsers} />
        ))}
        {open.length === 0 && !adding && (
          <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">
            No open tasks.
          </p>
        )}
        {done.length > 0 && (
          <details className="text-muted-foreground mt-3 text-xs">
            <summary className="hover:text-foreground cursor-pointer">
              {done.length} completed
            </summary>
            <div className="mt-2 space-y-2">
              {done.map((task) => (
                <TaskRow key={task.id} task={task} orgUsers={orgUsers} />
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

function TaskRow({ task, orgUsers }: { task: Task; orgUsers: OrgUser[] }) {
  const [isPending, startTransition] = useTransition();
  const completed = Boolean(task.completed_at);
  const assignee = orgUsers.find((u) => u.userId === task.assigned_to);

  function toggle() {
    const fd = new FormData();
    fd.set("task_id", task.id);
    fd.set("completed", String(!completed));
    startTransition(() => void toggleTaskCompletion(fd));
  }

  function handleDelete() {
    if (!confirm("Delete this task?")) return;
    const fd = new FormData();
    fd.set("task_id", task.id);
    startTransition(() => void deleteTask(fd));
  }

  return (
    <div className="bg-card group flex items-start gap-3 rounded-lg border p-3">
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        className="mt-0.5 shrink-0"
        aria-label={completed ? "Reopen task" : "Complete task"}
      >
        {completed ? (
          <CheckCircle2 className="text-foreground size-4" />
        ) : (
          <Circle className="text-muted-foreground hover:text-foreground size-4" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn("text-sm", completed && "text-muted-foreground line-through")}>
          {task.title}
        </div>
        {task.description && (
          <div className="text-muted-foreground mt-1 text-xs whitespace-pre-wrap">
            {task.description}
          </div>
        )}
        <div className="text-muted-foreground mt-1 flex flex-wrap gap-x-3 text-xs">
          {task.due_date && <span>Due {formatDate(task.due_date)}</span>}
          {assignee && <span>{assignee.displayName ?? assignee.email}</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="hover:bg-destructive/10 hover:text-destructive rounded p-1 opacity-0 transition group-hover:opacity-100"
        aria-label="Delete task"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}

function NewTaskForm({
  dealId,
  orgUsers,
  onClose,
}: {
  dealId: string;
  orgUsers: OrgUser[];
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [assignedTo, setAssignedTo] = useState<string>(UNASSIGNED);

  function handleSubmit(formData: FormData) {
    formData.set("deal_id", dealId);
    formData.set("assigned_to", assignedTo === UNASSIGNED ? "" : assignedTo);
    startTransition(async () => {
      setError(null);
      const result = await createTask(formData);
      if (!result.ok) setError(result.error);
      else onClose();
    });
  }

  return (
    <form action={handleSubmit} className="bg-card space-y-3 rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">New task</span>
        <button
          type="button"
          onClick={onClose}
          className="hover:bg-muted rounded p-1"
          aria-label="Close"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <Input name="title" placeholder="Task title" required disabled={isPending} />
      <Textarea
        name="description"
        rows={2}
        placeholder="Optional description"
        disabled={isPending}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">Due date</Label>
          <Input name="due_date" type="date" disabled={isPending} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Assignee</Label>
          <Select value={assignedTo} onValueChange={setAssignedTo} disabled={isPending}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
              {orgUsers.map((u) => (
                <SelectItem key={u.userId} value={u.userId}>
                  {u.displayName ?? u.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {error && <p className="text-destructive text-xs">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Adding…" : "Add task"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
