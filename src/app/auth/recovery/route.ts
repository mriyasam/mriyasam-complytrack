import { NextRequest, NextResponse } from "next/server";
import { authConfigured, supabaseServer } from "@/lib/supabase/server";
export async function GET(request: NextRequest) {
  const origin = process.env.APP_ORIGIN;
  if (!origin || !authConfigured()) return new NextResponse("Sign-in is not configured", { status: 503 });
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const client = await supabaseServer();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/login/password", origin), { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.redirect(new URL("/login?error=signin", origin), { headers: { "Cache-Control": "no-store" } });
}
