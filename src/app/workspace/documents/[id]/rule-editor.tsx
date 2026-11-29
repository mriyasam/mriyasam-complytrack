"use client";
import { useState } from "react";
import { saveRuleDraft } from "./actions";
type Rule = {
  initial_due_mode: string;
  initial_quantity: number | null;
  initial_unit: string | null;
  initial_warning_mode: string;
  initial_warning_quantity: number | null;
  initial_warning_unit: string | null;
  renewal_mode: string;
  renewal_quantity: number | null;
  renewal_unit: string | null;
  renewal_warning_mode: string;
  renewal_warning_quantity: number | null;
  renewal_warning_unit: string | null;
  calendar_basis: string;
  effective_from: string | null;
};
function Warning({
  kind,
  label,
  rule,
}: {
  kind: "initial" | "renewal";
  label: string;
  rule?: Rule;
}) {
  const mode = rule?.[`${kind}_warning_mode`],
    current = mode === "offset" ? rule?.[`${kind}_warning_unit`] : mode;
  const [unit, setUnit] = useState(current ?? "unspecified");
  const [quantity, setQuantity] = useState(
    String(rule?.[`${kind}_warning_quantity`] ?? 1),
  );
  const timed = ["days", "weeks", "months", "years"].includes(unit);
  return (
    <fieldset className="warning-editor">
      <legend>{label}</legend>
      <label>
        {label} quantity
        <input
          name={kind + "_warning_quantity"}
          type="number"
          min={0}
          max={100000}
          disabled={!timed}
          required={timed}
          value={timed ? quantity : ""}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </label>
      <label>
        {label} unit
        <select
          name={kind + "_warning_unit"}
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            setQuantity(
              ["days", "weeks", "months", "years"].includes(e.target.value)
                ? quantity || "1"
                : "",
            );
          }}
        >
          <option value="unspecified">Needs configuration</option>
          <option value="none">Not applicable</option>
          {["days", "weeks", "months", "years"].map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}
export function RuleEditor({ id, rule }: { id: string; rule?: Rule }) {
  const [initial, setInitial] = useState(
      rule?.initial_due_mode ?? "unspecified",
    ),
    [renewal, setRenewal] = useState(rule?.renewal_mode ?? "unspecified");
  return (
    <section className="data-panel admin-editor">
      <h2>Edit document rule</h2>
      <p className="panel-description">
        Saving creates a new draft version and retains the earlier versions.
        Drafts do not replace approved deadline rules.
      </p>
      <form action={saveRuleDraft} className="admin-form">
        <input type="hidden" name="id" value={id} />
        <label>
          Initial due
          <select
            name="initial_due_mode"
            value={initial}
            onChange={(e) => setInitial(e.target.value)}
          >
            {[
              ["unspecified", "Needs configuration"],
              ["before_start", "Before start"],
              ["start_date", "On start date"],
              ["offset_from_start", "After start date"],
              ["anniversary", "On anniversary"],
              ["manual", "Manual date"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Initial due quantity
          <input
            name="initial_quantity"
            type="number"
            min={0}
            max={100000}
            defaultValue={rule?.initial_quantity ?? 1}
            disabled={initial !== "offset_from_start"}
            required={initial === "offset_from_start"}
          />
        </label>
        <label>
          Initial due unit
          <select
            name="initial_unit"
            defaultValue={rule?.initial_unit ?? "months"}
            disabled={initial !== "offset_from_start"}
          >
            {["days", "weeks", "months", "years"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <Warning kind="initial" label="Initial warning" rule={rule} />
        <label>
          Renewal rule
          <select
            name="renewal_mode"
            value={renewal}
            onChange={(e) => setRenewal(e.target.value)}
          >
            {[
              ["unspecified", "Needs configuration"],
              ["none", "Does not renew"],
              ["interval", "Fixed interval"],
              ["expiry", "Until expiry"],
              ["manual", "Manual date"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Validity quantity
          <input
            name="renewal_quantity"
            type="number"
            min={1}
            max={100000}
            defaultValue={rule?.renewal_quantity ?? 1}
            disabled={renewal !== "interval"}
            required={renewal === "interval"}
          />
        </label>
        <label>
          Validity unit
          <select
            name="renewal_unit"
            defaultValue={rule?.renewal_unit ?? "years"}
            disabled={renewal !== "interval"}
          >
            {["days", "weeks", "months", "years"].map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <Warning kind="renewal" label="Renewal warning" rule={rule} />
        <label>
          Calendar basis
          <select
            name="calendar_basis"
            defaultValue={rule?.calendar_basis ?? "unresolved"}
          >
            <option value="unresolved">Needs configuration</option>
            <option value="calendar">Calendar dates</option>
            <option value="fixed_days">Fixed days</option>
          </select>
        </label>
        <label>
          Effective from
          <input
            name="effective_from"
            type="date"
            defaultValue={rule?.effective_from ?? ""}
          />
        </label>
        <div>
          <button className="small-action">Save rule draft</button>
        </div>
      </form>
    </section>
  );
}
