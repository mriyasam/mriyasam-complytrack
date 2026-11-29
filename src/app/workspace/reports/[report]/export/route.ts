import { requireAccess } from "@/lib/access";
import { pageAccess, complianceRows } from "@/lib/dashboard-data";
import { parseFilters } from "@/lib/dashboard-model";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ report: string }> },
) {
  await requireAccess();
  if (!(await pageAccess()).reports)
    return new Response("Access denied", { status: 403 });
  const { report } = await params;
  const kinds = {
    "employee-compliance": "employees",
    "document-follow-up": "follow_up",
    "renewal-forecast": "renewals",
  } as const;
  if (!(report in kinds)) return new Response("Not found", { status: 404 });
  const kind = kinds[report as keyof typeof kinds],
    f = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const columns =
    kind === "employees"
      ? [
          "employee_code",
          "first_name",
          "last_name",
          "employment_status",
          "hire_category",
          "start_date",
          "compliance_percent",
          "outstanding_count",
          "review_count",
        ]
      : [
          "employee_code",
          "first_name",
          "last_name",
          "document_name",
          "category_name",
          "required_input",
          "status_code",
          "current_due_on",
          "rule_status",
        ];
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[\s]*[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(
          encoder.encode("\uFEFF" + columns.map(cell).join(",") + "\r\n"),
        );
        let page = 0;
        while (true) {
          const data = await complianceRows({ ...f, page, size: 100 }, kind);
          for (const row of data.items)
            controller.enqueue(
              encoder.encode(
                columns.map((k) => cell(row[k])).join(",") + "\r\n",
              ),
            );
          if ((page + 1) * 100 >= data.total) break;
          page++;
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${report}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
