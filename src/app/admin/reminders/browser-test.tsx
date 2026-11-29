"use client";
import { useState } from "react";
export function BrowserReminderTest({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="small-action"
        type="button"
        disabled={!enabled}
        onClick={() => setOpen(true)}
      >
        Show test pop-up
      </button>
      {!enabled && <p>Enable browser pop-ups and save to test.</p>}
      {open && (
        <div
          className="reminder-popover"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-reminder-title"
        >
          <h3 id="test-reminder-title">Test reminder</h3>
          <p>
            This is a test. Real employee reminder delivery is not enabled yet.
          </p>
          <button
            className="small-action"
            autoFocus
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        </div>
      )}
    </>
  );
}
