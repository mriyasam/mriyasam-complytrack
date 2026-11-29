"use client";
export default function DataError({ reset }: { reset: () => void }) {
  return (
    <section className="data-panel" role="alert">
      <h1>This view couldn’t be loaded</h1>
      <p>
        Your data connection or page permissions may have changed. Try again, or
        contact your administrator.
      </p>
      <button className="small-action" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
