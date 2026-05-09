import { ExternalLink } from "lucide-react";

import { formatDate } from "@/lib/utils/date";

import { FilesSection } from "./files-section";
import { TagsSection } from "./tags-section";

interface Props {
  deal: {
    id: string;
    website: string | null;
    country: string | null;
    createdAt: string;
  };
  files: Array<{
    id: string;
    filename: string;
    storage_path: string;
    size_bytes: number | null;
    mime_type: string | null;
    created_at: string;
  }>;
  tags: Array<{ id: string; name: string }>;
}

export function DealSidebar({ deal, files, tags }: Props) {
  return (
    <aside className="space-y-8">
      <section>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Details
        </h2>
        <dl className="mt-3 space-y-3 text-sm">
          {deal.website && (
            <div>
              <dt className="text-muted-foreground text-xs">Website</dt>
              <dd className="mt-0.5">
                <a
                  href={deal.website.startsWith("http") ? deal.website : `https://${deal.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground inline-flex items-center gap-1 break-all"
                >
                  {deal.website}
                  <ExternalLink className="size-3" />
                </a>
              </dd>
            </div>
          )}
          {deal.country && (
            <div>
              <dt className="text-muted-foreground text-xs">Country</dt>
              <dd className="mt-0.5">{deal.country}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted-foreground text-xs">Created</dt>
            <dd className="mt-0.5">{formatDate(deal.createdAt)}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Tags
        </h2>
        <div className="mt-3">
          <TagsSection dealId={deal.id} tags={tags.map((t) => ({ id: t.id, name: t.name }))} />
        </div>
      </section>

      <section>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Files
        </h2>
        <div className="mt-3">
          <FilesSection dealId={deal.id} files={files} />
        </div>
      </section>
    </aside>
  );
}
