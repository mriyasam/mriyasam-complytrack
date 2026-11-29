import { pageAccess } from "@/lib/dashboard-data";
import { requireAccess } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { saveReminders } from "../actions";
import { BrowserReminderTest } from "./browser-test";
export default async function Reminders({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; message?: string }>;
}) {
  if (!(await pageAccess()).reminders) return <AccessDenied />;
  const a = await requireAccess(),
    p = await searchParams,
    db = await supabaseServer();
  const [prefs, history] = await Promise.all([
    db
      .from("reminder_preferences")
      .select("*")
      .eq("user_id", a.userId)
      .maybeSingle(),
    db
      .from("sent_reminder_history")
      .select("id,subject,sent_at,sender_email,body_snapshot")
      .order("sent_at", { ascending: false })
      .limit(100),
  ]);
  if (prefs.error || history.error)
    throw new Error("Reminder data unavailable");
  const r = prefs.data,
    message = history.data.find((m) => m.id === p.message);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Reminders</h1>
          <p>Manage email and browser reminder preferences.</p>
        </div>
      </div>
      {p.error && (
        <p role="alert">
          Preferences could not be saved. Check the delivery options.
        </p>
      )}
      {p.saved && <p role="status">Reminder preferences saved.</p>}
      <div className="dashboard-two">
        <section className="data-panel">
          <h2>Reminder preferences</h2>
          <form action={saveReminders} className="admin-form">
            <label>
              Due reminders
              <select name="due" defaultValue={r?.due_delivery ?? "off"}>
                <option value="off">Off</option>
                <option value="individual">Individual emails</option>
                <option value="daily">One daily email</option>
              </select>
            </label>
            <label className="check-label">
              <input
                name="digest"
                type="checkbox"
                defaultChecked={r?.digest_enabled ?? false}
              />{" "}
              Weekly digest
            </label>
            <label>
              Weekly delivery day
              <select name="weekday" defaultValue={r?.digest_weekday ?? 1}>
                {[
                  "Sunday",
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                ].map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Alberta delivery time
              <input
                name="time"
                type="time"
                required
                defaultValue={r?.digest_local_time?.slice(0, 5) ?? "09:00"}
              />
            </label>
            <label>
              Lookahead
              <select
                name="lookahead"
                defaultValue={r?.digest_lookahead ?? "1_month"}
              >
                <option value="2_weeks">2 weeks</option>
                <option value="1_month">1 month</option>
                <option value="2_months">2 months</option>
                <option value="3_months">3 months</option>
              </select>
            </label>
            <label className="check-label">
              <input
                name="overdue"
                type="checkbox"
                defaultChecked={r?.include_overdue ?? false}
              />{" "}
              Include overdue items
            </label>
            <label className="check-label">
              <input
                name="browser"
                type="checkbox"
                defaultChecked={r?.browser_enabled ?? false}
              />{" "}
              Enable browser pop-ups
            </label>
            <div>
              <button className="small-action">Save preferences</button>
            </div>
          </form>
          <p className="data-note">
            Preferences are stored. Automatic email scheduling and employee
            pop-up delivery are not enabled yet.
          </p>
        </section>
        <section className="data-panel">
          <h2>Browser pop-ups</h2>
          <p>Browser reminders are separate from email preferences.</p>
          <BrowserReminderTest enabled={r?.browser_enabled ?? false} />
        </section>
      </div>
      <section className="data-panel">
        <h2>Sent emails</h2>
        <p>
          {a.role === "super_admin"
            ? "All recipients visible to your account."
            : "Your sent-email history."}{" "}
          Test emails are excluded.
        </p>
        <div className="table-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Date sent</th>
                <th>Sender email</th>
              </tr>
            </thead>
            <tbody>
              {history.data.map((m) => (
                <tr key={m.id}>
                  <td>
                    <a className="text-link" href={"?message=" + m.id}>
                      {m.subject}
                    </a>
                  </td>
                  <td>
                    {m.sent_at
                      ? new Intl.DateTimeFormat("en-CA", {
                          timeZone: "America/Edmonton",
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(m.sent_at))
                      : "—"}
                  </td>
                  <td>{m.sender_email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!history.data.length && (
          <p className="empty-message">No sent emails.</p>
        )}
        {message && (
          <details open>
            <summary>{message.subject}</summary>
            <pre className="message-snapshot">
              {typeof message.body_snapshot === "string"
                ? message.body_snapshot
                : JSON.stringify(message.body_snapshot, null, 2)}
            </pre>
            <a href="/admin/reminders">Close</a>
          </details>
        )}
      </section>
    </>
  );
}
