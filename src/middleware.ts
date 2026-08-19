import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase session on every request and redirects
// unauthenticated users away from the dashboard. The mock-serving gateway
// (/api/m/*) is excluded via the matcher below — it authenticates with
// per-project API keys, not Supabase sessions.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  // TEMPORARY diagnostic for a Vercel-only middleware crash -- reports
  // presence/length only, never the actual secret values. Remove once
  // the "URL and Key are required" root cause is confirmed.
  console.log("[mw-diag]", {
    hasUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    urlLen: process.env.NEXT_PUBLIC_SUPABASE_URL?.length ?? 0,
    hasKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    keyLen: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length ?? 0,
    vercelEnv: process.env.VERCEL_ENV,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // /reset-password/confirm is excluded: reaching it means Supabase just
  // exchanged a recovery token for a session, and bouncing that session to
  // /dashboard would skip the "set a new password" step entirely.
  const isAuthRoute = (request.nextUrl.pathname.startsWith("/login") ||
    request.nextUrl.pathname.startsWith("/signup") ||
    request.nextUrl.pathname.startsWith("/reset-password")) &&
    !request.nextUrl.pathname.startsWith("/reset-password/confirm");
  const isDashboardRoute = request.nextUrl.pathname.startsWith("/dashboard");

  if (!user && isDashboardRoute) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api/m|_next/static|_next/image|favicon.ico).*)",
  ],
};
