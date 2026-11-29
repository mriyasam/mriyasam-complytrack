import { requireAccess } from "@/lib/access";
export default async function Profile() {
  const a = await requireAccess();
  const password =
    a.provider === "google"
      ? "https://myaccount.google.com/security"
      : "/login/password";
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>My profile</h1>
          <p>Your account and sign-in details.</p>
        </div>
      </div>
      <section className="data-panel">
        <dl className="employee-details">
          <div>
            <dt>Name</dt>
            <dd>{a.displayName}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{a.email}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{a.role.replaceAll("_", " ")}</dd>
          </div>
          <div>
            <dt>Sign-in provider</dt>
            <dd>
              {a.provider === "google" ? "Google" : "Email and password"}
            </dd>
          </div>
        </dl>
        <p>
          Your administrator manages application access. Use the password option below to manage your sign-in settings.
        </p>
        <a
          className="small-action"
          href={password}
          target="_blank"
          rel="noopener noreferrer"
        >
          Reset password ↗
        </a>
      </section>
    </>
  );
}
