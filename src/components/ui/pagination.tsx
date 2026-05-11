import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  hrefForPage: (page: number) => string;
}

export function Pagination({ page, pageSize, total, hrefForPage }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  if (totalPages <= 1 && total === 0) return null;

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        Showing {from}–{to} of {total.toLocaleString()}
      </span>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" asChild disabled={page <= 1}>
          {page <= 1 ? (
            <span>
              <ChevronLeft className="size-3.5" />
              Previous
            </span>
          ) : (
            <Link href={hrefForPage(page - 1)}>
              <ChevronLeft className="size-3.5" />
              Previous
            </Link>
          )}
        </Button>
        <span className="text-muted-foreground px-2 text-xs">
          Page {page} of {totalPages}
        </span>
        <Button variant="outline" size="sm" asChild disabled={page >= totalPages}>
          {page >= totalPages ? (
            <span>
              Next
              <ChevronRight className="size-3.5" />
            </span>
          ) : (
            <Link href={hrefForPage(page + 1)}>
              Next
              <ChevronRight className="size-3.5" />
            </Link>
          )}
        </Button>
      </div>
    </div>
  );
}
