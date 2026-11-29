import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseFilters,
  filterQuery,
  safeReturnPath,
  displayDate,
} from "../src/lib/dashboard-model.ts";
test("filter parsing bounds paging and rejects unsupported sort and band values", () => {
  const f = parseFilters({
    page: "-1",
    size: "9999",
    risk: "-2",
    sort: "DROP TABLE",
    band: "other",
    q: "  SYN-0001  ",
  });
  assert.equal(f.page, 0);
  assert.equal(f.size, 10);
  assert.equal(f.risk, 30);
  assert.equal(f.sort, "last_name");
  assert.equal(f.band, "all");
  assert.equal(f.q, "SYN-0001");
  assert.equal(
    parseFilters({ risk: "0", size: "100", band: "unknown" }).risk,
    0,
  );
});
test("drilldown queries preserve employee filters and can reset pagination", () => {
  const f = parseFilters({
    status: "terminated",
    hire: "education_based",
    cohort: "licensing",
    q: "Sample Employee",
    page: "3",
    size: "25",
  });
  const query = new URLSearchParams(filterQuery(f, { band: "100", page: 0 }));
  assert.equal(query.get("status"), "terminated");
  assert.equal(query.get("cohort"), "licensing");
  assert.equal(query.get("band"), "100");
  assert.equal(query.get("page"), "0");
  assert.equal(query.get("q"), "Sample Employee");
  assert.equal(query.get("size"), "25");
});
test("detail return navigation accepts only known internal list paths", () => {
  assert.equal(
    safeReturnPath("/workspace/reports/employee-compliance?page=2&band=100"),
    "/workspace/reports/employee-compliance?page=2&band=100",
  );
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/workspace/../../login",
    "/workspace\\evil",
    "/admin/users",
    "javascript:alert(1)",
  ])
    assert.equal(safeReturnPath(value), "/workspace/employees");
});
test("date-only display does not shift to the previous day", () => {
  assert.match(displayDate("2026-11-12"), /12/);
  assert.equal(displayDate(null), "—");
});
