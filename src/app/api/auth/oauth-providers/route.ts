import { NextResponse } from "next/server";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey || supabaseUrl.includes("placeholder")) {
    return NextResponse.json({ google: false });
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ google: false });
    }

    const data = await res.json().catch(() => ({}));
    return NextResponse.json({
      google: data?.external?.google === true,
    });
  } catch {
    return NextResponse.json({ google: false });
  }
}
