import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsLoading() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <Skeleton className="h-9 w-32" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <Skeleton className="mt-8 h-72 w-full" />
      <Skeleton className="mt-8 h-72 w-full" />
    </div>
  );
}
