import Link from "next/link";

import { NewDealForm } from "./new-deal-form";

export default function NewDealPage() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-6 md:px-8 md:py-10">
      <Link href="/deals" className="text-muted-foreground hover:text-foreground text-sm">
        ← Back to deals
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">New deal</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Add a deal manually. Once email ingestion is wired up, most deals will land here on their
        own.
      </p>

      <div className="mt-8">
        <NewDealForm />
      </div>
    </div>
  );
}
