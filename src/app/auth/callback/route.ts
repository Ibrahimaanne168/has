import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin: requestOrigin } = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const origin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : requestOrigin;

  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") || "/inscription?oauth=1";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/inscription?oauth=1";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(
          `${origin}/inscription?oauth_error=${encodeURIComponent(error.message)}`
        );
      }
    } catch {
      return NextResponse.redirect(
        `${origin}/inscription?oauth_error=${encodeURIComponent(
          "Impossible de finaliser l'authentification."
        )}`
      );
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
