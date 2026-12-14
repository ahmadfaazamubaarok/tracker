import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ALLOWED_EMAIL = (
  process.env.ALLOWED_EMAIL || "ahmadfaazamubaarok26@gmail.com"
)
  .trim()
  .toLowerCase();

const PUBLIC_AUTH_ROUTES = [
  "/auth/login",
  "/auth/callback",
  "/auth/setup",
  "/auth/forgot_password",
  "/auth/reset_password",
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Allow build/static assets if env not yet configured
  if (!url || !anonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicAuth = PUBLIC_AUTH_ROUTES.some((route) =>
    pathname.startsWith(route)
  );
  const isApiAuth = pathname.startsWith("/api/auth/");

  if (!user && !isPublicAuth && !isApiAuth) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { status: "gagal", pesan: "Sesi berakhir. Silakan login kembali." },
        { status: 401 }
      );
    }
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth/login";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  if (user && (user.email ?? "").trim().toLowerCase() !== ALLOWED_EMAIL) {
    await supabase.auth.signOut();
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { status: "gagal", pesan: "Akses ditolak." },
        { status: 403 }
      );
    }
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth/login";
    redirectUrl.search = "?error=unauthorized";
    return NextResponse.redirect(redirectUrl);
  }

  if (user && (pathname === "/auth/login" || pathname === "/auth/setup")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
