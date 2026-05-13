import { DealDetailsCard } from "./details-card";
import { FilesSection } from "./files-section";
import { FundsSection } from "./funds-section";
import { MemoButton } from "./memo-button";
import { SourceCard } from "./source-card";
import { SupportingInfoCard } from "./supporting-info-card";
import { TagsSection } from "./tags-section";
import { ThesisFitCard } from "./thesis-fit-card";

interface Props {
  deal: {
    id: string;
    name: string;
    description: string | null;
    website: string | null;
    country: string | null;
    createdAt: string;
    sector: string | null;
    round: string | null;
    dealSizeUsd: number | null;
    ndaStatus: string | null;
    sourceType: string | null;
    sourceNotes: string | null;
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
  dealFunds: Array<{ id: string; name: string }>;
  availableFunds: Array<{ id: string; name: string }>;
  originatorName: string | null;
  thesisFitScore: number | null;
  thesisFitExplanation: string | null;
  thesisScoredAt: string | null;
}

export function DealSidebar({
  deal,
  files,
  tags,
  dealFunds,
  availableFunds,
  originatorName,
  thesisFitScore,
  thesisFitExplanation,
  thesisScoredAt,
}: Props) {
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

      <SupportingInfoCard
        dealId={deal.id}
        sector={deal.sector}
        round={deal.round}
        dealSizeUsd={deal.dealSizeUsd}
        ndaStatus={deal.ndaStatus}
      />

      <SourceCard
        dealId={deal.id}
        sourceType={deal.sourceType}
        sourceNotes={deal.sourceNotes}
        originatorName={originatorName}
      />

      <ThesisFitCard
        dealId={deal.id}
        score={thesisFitScore}
        explanation={thesisFitExplanation}
        scoredAt={thesisScoredAt}
      />

      <section>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Funds
        </h2>
        <div className="mt-3">
          <FundsSection
            dealId={deal.id}
            selectedFunds={dealFunds}
            availableFunds={availableFunds}
          />
        </div>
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

      <section>
        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          AI tools
        </h2>
        <div className="mt-3">
          <MemoButton dealId={deal.id} />
        </div>
      </section>
    </aside>
  );
}
