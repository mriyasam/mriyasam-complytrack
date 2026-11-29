"use client";
export default function AppError({ reset }: { reset: () => void }) {
  return (
    <main className="login-main">
      <section className="login-card" role="alert">
        <h1>This view couldn’t be loaded</h1>
        <p>
          The data connection or your permissions may have changed. Try again,
          or sign in again.
        </p>
        <button className="login-button primary" onClick={reset}>
          Try again
        </button>
        <p>
          <a href="/login">Return to sign-in</a>
        </p>
      </section>
    </main>
  );
}
