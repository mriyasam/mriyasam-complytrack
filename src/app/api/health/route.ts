export async function GET() {
  return Response.json(
    { service: "bcs-complytrack", status: "ok", phase: "foundation" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
