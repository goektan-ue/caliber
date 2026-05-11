import { redirect } from "next/navigation";

// The marketing landing page lives under `src/app/_archive/landing-page-original.tsx`
// and is not currently routed. Visitors land directly on the sign-in screen, which
// also surfaces a "Try the demo" entry point.
export default function Home() {
  redirect("/sign-in");
}
