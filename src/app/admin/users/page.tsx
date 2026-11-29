import { z } from "zod";
import { pageAccess } from "@/lib/dashboard-data";
import { AccessDenied } from "@/components/compliance/app-shell";
import { requireAccess } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { ROLES } from "@/lib/auth-policy";
import { DataGrid, type GridColumn } from "@/components/compliance/data-grid";
import { parseFilters, type SearchParams } from "@/lib/dashboard-model";
import { UserEditor } from "./user-editor";
const UserSchema = z.object({
  email: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  role: z.string(),
  active: z.boolean(),
  menu_access: z.record(z.string(), z.boolean()).nullable().optional(),
});
const columns: GridColumn[] = [
  { key: "first_name", label: "First name", type: "user" },
  { key: "last_name", label: "Last name", type: "user" },
  { key: "email", label: "Email" },
  { key: "role", label: "Role", type: "status" },
  { key: "status_label", label: "Status", type: "status", sortable: false },
  { key: "action", label: "Actions", type: "user_edit", sortable: false },
];
export default async function Users({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireAccess();
  if (
    !(await pageAccess()).users ||
    !["super_admin", "admin"].includes(actor.role)
  )
    return <AccessDenied />;
  const canManage = true;
  const p = await searchParams,
    f = parseFilters(p),
    value = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  const { data, error } = await (
    await supabaseServer()
  ).rpc("list_app_user_details");
  const parsed = z.array(UserSchema).safeParse(data);
  if (error || !parsed.success) throw new Error("User list unavailable");
  const users = parsed.data.filter((u) => u.email !== "m@mriyas.com"),
    role = value("role"),
    status = ["active", "disabled", "all"].includes(value("status"))
      ? value("status")
      : "all",
    q = value("q").trim().toLowerCase().slice(0, 100);
  const sort = ["first_name", "last_name", "email", "role"].includes(
    value("sort"),
  )
    ? value("sort")
    : "last_name";
  const filtered = users
    .filter(
      (u) =>
        (!role || u.role === role) &&
        (status === "all" || u.active === (status === "active")) &&
        `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(q),
    )
    .sort(
      (a, b) =>
        String(a[sort as keyof typeof a]).localeCompare(
          String(b[sort as keyof typeof b]),
        ) * (f.desc ? -1 : 1),
    );
  const page = Math.min(
      f.page,
      Math.max(0, Math.ceil(filtered.length / f.size) - 1),
    ),
    edit = users.find((u) => u.email === value("edit"));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>User management</h1>
          <p>Manage accounts and page permissions.</p>
        </div>
        {canManage && (
          <a className="small-action" href="#user-editor">
            Add user
          </a>
        )}
      </div>
      {p.error && (
        <p role="alert">
          The change could not be saved. Check the email, names and role.
        </p>
      )}
      {p.saved && <p role="status">User access saved.</p>}
      <form method="get" className="filter-panel" aria-label="Filter users">
        <label className="search-filter">
          Search users
          <input
            name="q"
            type="search"
            placeholder="First name, last name or email"
            defaultValue={value("q")}
          />
        </label>
        <label>
          Role
          <select name="role" defaultValue={role}>
            <option value="">All roles</option>
            {ROLES.filter(
              (r) => actor.role === "super_admin" || r !== "super_admin",
            ).map((r) => (
              <option key={r} value={r}>
                {r.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </label>
        <input type="hidden" name="size" value={f.size} />
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="desc" value={String(f.desc)} />
        <div className="filter-actions">
          <button className="small-action">Apply filters</button>
          <a href="/admin/users">Reset filters</a>
        </div>
      </form>
      <section className="data-panel users-panel">
        <h2>Users</h2>
        <p className="panel-description">
          Select a name or Edit to update a provisioned account.
        </p>
        <DataGrid
          data={{
            items: filtered
              .slice(page * f.size, (page + 1) * f.size)
              .map((u) => ({
                ...u,
                status_label: u.active ? "active" : "disabled",
              })),
            total: filtered.length,
            page,
            page_size: f.size,
          }}
          filters={{ ...f, sort, page }}
          columns={
            canManage
              ? columns
              : columns
                  .filter((c) => c.type !== "user_edit")
                  .map((c) =>
                    c.type === "user" ? { ...c, type: undefined } : c,
                  )
          }
          label="Users"
          empty="No users match these filters."
        />
      </section>
      {canManage && (
        <section id="user-editor" className="data-panel admin-editor">
          <h2>{edit ? "Edit user" : "Add user"}</h2>
          <UserEditor
            key={edit?.email ?? "new"}
            user={edit}
            actorRole={actor.role}
            protectedAccount={
              actor.role === "admin" &&
              Boolean(
                edit && (edit.role === "admin" || edit.email === actor.email),
              )
            }
          />
          <p className="panel-description">
            Provisioned accounts use their approved sign-in method. Clear Active
            to disable application access.
          </p>
        </section>
      )}
    </>
  );
}
