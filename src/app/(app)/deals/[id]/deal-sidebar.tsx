import { DealDetailsCard } from "./details-card";
import { FilesSection } from "./files-section";
import { TagsSection } from "./tags-section";

interface Props {
  deal: {
    id: string;
    name: string;
    description: string | null;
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
      <DealDetailsCard
        dealId={deal.id}
        name={deal.name}
        description={deal.description}
        website={deal.website}
        country={deal.country}
        createdAt={deal.createdAt}
      />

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
