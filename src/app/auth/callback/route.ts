import { NextRequest, NextResponse } from "next/server";
import { authConfigured, supabaseServer } from "@/lib/supabase/server";
import { currentAccess } from "@/lib/access";
export async function GET(request: NextRequest) {
  const origin = process.env.APP_ORIGIN;
  if (!origin || !authConfigured())
    return new NextResponse("Sign-in is not configured", { status: 503 });
  const client = await supabaseServer();
  const code = request.nextUrl.searchParams.get("code");
  if (code && !request.nextUrl.searchParams.has("error")) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error && (await currentAccess()))
      return NextResponse.redirect(new URL("/workspace", origin), {
        headers: { "Cache-Control": "no-store" },
      });
  }
  await client.auth.signOut({ scope: "local" });
  return NextResponse.redirect(new URL("/login?error=access", origin), {
    headers: { "Cache-Control": "no-store" },
  });
}
