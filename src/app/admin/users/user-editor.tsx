"use client";
import { useState } from "react";
import { ROLES } from "@/lib/auth-policy";
import { saveUser } from "./actions";
const pages = [
  ["dashboard", "Dashboard"],
  ["employees", "Employees"],
  ["documents", "Documents"],
  ["reports", "Reports"],
  ["users", "User management"],
  ["templates", "Template management"],
  ["cohorts", "Manage cohorts"],
  ["reminders", "Reminders"],
] as const;
function defaults(role: string) {
  return Object.fromEntries(
    pages.map(([k]) => [
      k,
      role === "super_admin" ||
        role === "admin" ||
        (k !== "users" &&
          (["admin", "manager"].includes(role) ||
            ["dashboard", "reports"].includes(k))),
    ]),
  );
}
export function UserEditor({
  user,
  actorRole = "super_admin",
  protectedAccount = false,
}: {
  actorRole?: string;
  protectedAccount?: boolean;
  user?: {
    email: string;
    first_name: string;
    last_name: string;
    role: string;
    active: boolean;
    menu_access?: Record<string, boolean> | null;
  };
}) {
  const [role, setRole] = useState(user?.role ?? "viewer"),
    [access, setAccess] = useState<Record<string, boolean>>(
      user?.menu_access ?? defaults(user?.role ?? "viewer"),
    );
  return (
    <form action={saveUser} className="admin-form">
      <label>
        First name
        <input
          name="first"
          maxLength={150}
          defaultValue={user?.first_name ?? ""}
        />
      </label>
      <label>
        Last name
        <input
          name="last"
          maxLength={250}
          defaultValue={user?.last_name ?? ""}
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          defaultValue={user?.email ?? ""}
          readOnly={Boolean(user)}
        />
      </label>
      <label>
        Role
        <select
          disabled={protectedAccount}
          name="role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setAccess(defaults(e.target.value));
          }}
        >
          {ROLES.filter(
            (r) => actorRole === "super_admin" || r !== "super_admin",
          ).map((r) => (
            <option key={r} value={r}>
              {r.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </label>
      <label className="check-label">
        <input
          disabled={protectedAccount}
          name="active"
          type="checkbox"
          defaultChecked={user?.active ?? true}
        />{" "}
        Active
      </label>
      {protectedAccount && (
        <>
          <input type="hidden" name="role" value={user?.role} />
          <input type="hidden" name="active" value={user?.active ? "on" : ""} />
          <p className="full-field">
            Protected administrator: only a Super Admin can change this
            account’s role, status or menu access.
          </p>
        </>
      )}
      <fieldset className="full-field access-options">
        <legend>Menu access</legend>
        {pages.map(([k, label]) => (
          <label key={k} className="check-label">
            <input
              type="checkbox"
              aria-label={label + " access"}
              checked={role === "super_admin" || Boolean(access[k])}
              disabled={
                protectedAccount ||
                role === "super_admin" ||
                (k === "users" && role !== "admin")
              }
              onChange={(e) => setAccess({ ...access, [k]: e.target.checked })}
            />
            {label}
            <input
              type="hidden"
              name={"access_" + k}
              value={String(
                role === "super_admin" ||
                  ((k !== "users" || role === "admin") && Boolean(access[k])),
              )}
            />
          </label>
        ))}
      </fieldset>
      <p className="panel-description full-field">
        Super Admins manage protected accounts. Changing a role restores that
        role’s default menu access; individual menus can then be adjusted.
      </p>
      <div>
        <button className="small-action">Save user access</button>{" "}
        <a href="/admin/users">Cancel</a>
      </div>
    </form>
  );
}
