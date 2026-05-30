import { redirect } from "next/navigation";

// Public deployments (recruiter-facing) drop visitors straight into the demo.
// Real users sign in via /sign-in directly (bookmarked / linked from emails).
// The original marketing landing lives under `src/app/_archive/landing-page-original.tsx`
// if it ever needs to be re-routed.
export default function Home() {
  redirect("/demo");
}
