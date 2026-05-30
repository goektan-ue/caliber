import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = [
  "/",
  "/sign-in",
  "/sign-up",
  "/welcome",
  "/forgot-password",
  "/reset-password",
];

/**
 * In showcase mode (SHOWCASE_MODE=true on the recruiter-facing deploy),
 * all auth-adjacent routes redirect to /demo. The app behaves as if the
 * only thing it can do is show the demo — no sign-up, no real sign-in,
 * no password reset, no write-paths that would otherwise hit the database.
 * The actual app routes still exist in the code and re-activate as soon
 * as SHOWCASE_MODE is unset for a real customer install.
 */
const SHOWCASE_BLOCKED_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/welcome",
  "/onboarding",
  "/auth/",
];

/**
 * Refresh the Supabase auth session on every request and gate protected routes.
 *
 * The dance with cookies (set on both the inbound request and the outbound
 * response) is required so that Server Components in the same request see the
 * refreshed token without a hard reload.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do NOT add code between createServerClient and getUser — the Supabase docs
  // are emphatic that this can desync the session and silently log users out.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Showcase mode: lock all auth-adjacent routes into /demo so the public
  // recruiter-facing deploy can't be probed for sign-up flows that would
  // otherwise hit a database that may not even be wired up here.
  if (process.env.SHOWCASE_MODE === "true") {
    const blocked = SHOWCASE_BLOCKED_PREFIXES.some(
      (p) => path === p.replace(/\/$/, "") || path.startsWith(p),
    );
    if (blocked) {
      const url = request.nextUrl.clone();
      url.pathname = "/demo";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const isPublic =
    PUBLIC_PATHS.includes(path) ||
    path.startsWith("/auth/") ||
    path.startsWith("/api/") ||
    path.startsWith("/_next") ||
    path.startsWith("/demo");

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
