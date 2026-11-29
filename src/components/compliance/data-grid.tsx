"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useTable,
  tableFeatures,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, useState, Fragment } from "react";
import { EmployeeExpansion } from "./employee-expansion";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import {
  type RowPage,
  type DataRow,
  type Filters,
  displayDate,
  rowText,
  statusLabels,
} from "@/lib/dashboard-model";
const features = tableFeatures({});
export type GridColumn = {
  key: string;
  label: string;
  type?:
    | "employee"
    | "score"
    | "status"
    | "date"
    | "user"
    | "user_edit"
    | "document";
  sortable?: boolean;
};
export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`status-badge status-${value}`}>
      {statusLabels[value] ?? value.replaceAll("_", " ")}
    </span>
  );
}
export function DataGrid({
  data,
  columns,
  filters: f,
  label,
  expandEmployees = false,
  empty = "No records match these filters.",
}: {
  data: RowPage;
  columns: GridColumn[];
  filters: Filters;
  label: string;
  empty?: string;
  expandEmployees?: boolean;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const path = usePathname(),
    search = useSearchParams(),
    router = useRouter();
  const from = path + (search.size ? "?" + search.toString() : "");
  const change = (patch: Record<string, string>) => {
    const query = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) query.set(k, v);
    router.push(path + "?" + query.toString());
  };
  const defs = useMemo<ColumnDef<typeof features, DataRow>[]>(
    () =>
      columns.map((c) => ({
        accessorKey: c.key,
        id: c.key,
        header: c.label,
        cell: ({ row, getValue }) => {
          const value = getValue();
          if (c.type === "user" || c.type === "user_edit")
            return (
              <Link
                className="employee-link"
                href={`?edit=${encodeURIComponent(String(row.original.email))}`}
              >
                {c.type === "user_edit" ? "Edit" : rowText(row.original, c.key)}
              </Link>
            );
          if (c.type === "document")
            return (
              <Link
                className="employee-link"
                href={`/workspace/documents/${row.original.id}`}
              >
                {rowText(row.original, c.key)}
              </Link>
            );
          if (c.type === "employee") {
            const id = row.original.employee_id ?? row.original.id;
            return (
              <Link
                className="employee-link"
                href={`/workspace/employees/${id}?from=${encodeURIComponent(from)}`}
              >
                {rowText(row.original, c.key)}
              </Link>
            );
          }
          if (c.type === "score")
            return value === null || value === undefined ? (
              "Not assessed"
            ) : (
              <span>
                {String(value)}%
                {row.original.percentage_method === "sample" && (
                  <span className="sample-dot" title="Sample percentage">
                    *
                  </span>
                )}
              </span>
            );
          if (c.type === "status")
            return <StatusBadge value={String(value ?? "not_assessed")} />;
          if (c.type === "date") return displayDate(value);
          return rowText(row.original, c.key);
        },
      })),
    [columns, from],
  );
  const table = useTable({
    features,
    data: data.items,
    columns: defs,
    getRowId: (r) => String(r.id),
  });
  const sortable = (id: string) =>
    columns.find((c) => c.key === id)?.sortable !== false;
  const sorted = (id: string) =>
    f.sort === id ? (f.desc ? "desc" : "asc") : false;
  const pages = Math.max(1, Math.ceil(data.total / data.page_size));
  return (
    <div className="data-grid">
      <div className="table-scroll">
        <table>
          <caption className="sr-only">{label}</caption>
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {expandEmployees && <th scope="col">Details</th>}
                {g.headers.map((h) => (
                  <th
                    key={h.id}
                    scope="col"
                    aria-sort={
                      sorted(h.column.id) === "asc"
                        ? "ascending"
                        : sorted(h.column.id) === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {sortable(h.column.id) ? (
                      <button
                        type="button"
                        onClick={() =>
                          change({
                            sort: h.column.id,
                            desc: String(
                              f.sort === h.column.id ? !f.desc : false,
                            ),
                            page: "0",
                          })
                        }
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {sorted(h.column.id) === "asc" ? (
                          <ArrowUp size={12} />
                        ) : sorted(h.column.id) === "desc" ? (
                          <ArrowDown size={12} />
                        ) : (
                          <ArrowUpDown size={12} />
                        )}
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => {
              const id = String(row.original.employee_id ?? row.original.id),
                open = expanded.has(id);
              return (
                <Fragment key={row.id}>
                  <tr>
                    {expandEmployees && (
                      <td>
                        <button
                          className="expand-employee"
                          type="button"
                          aria-expanded={open}
                          aria-controls={`employee-documents-${id}`}
                          aria-label={`${open ? "Collapse" : "Expand"} documents for ${row.original.first_name} ${row.original.last_name}`}
                          onClick={() =>
                            setExpanded((previous) => {
                              const next = new Set(previous);
                              if (next.has(id)) next.delete(id);
                              else next.add(id);
                              return next;
                            })
                          }
                        >
                          {open ? "▾" : "▸"}
                        </button>
                      </td>
                    )}
                    {row.getAllCells().map((c) => (
                      <td key={c.id}>
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </td>
                    ))}
                  </tr>
                  {expandEmployees && open && (
                    <tr id={`employee-documents-${id}`}>
                      <td colSpan={columns.length + 1}>
                        <EmployeeExpansion id={id} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {!data.items.length && (
              <tr>
                <td
                  colSpan={columns.length + (expandEmployees ? 1 : 0)}
                  className="empty-cell"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="grid-footer">
        <span className="result-count">
          {data.total
            ? `${data.page * data.page_size + 1}–${Math.min((data.page + 1) * data.page_size, data.total)} of ${data.total}`
            : "0 records"}
        </span>
        <label>
          Rows per page
          <select
            aria-label="Rows per page"
            value={data.page_size}
            onChange={(e) => change({ size: e.target.value, page: "0" })}
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <span>
          Page {data.page + 1} of {pages}
        </span>
        <button
          type="button"
          disabled={data.page === 0}
          onClick={() => change({ page: String(data.page - 1) })}
        >
          ‹ Prev
        </button>
        <button
          type="button"
          disabled={data.page + 1 >= pages}
          onClick={() => change({ page: String(data.page + 1) })}
        >
          Next ›
        </button>
      </div>
    </div>
  );
}
