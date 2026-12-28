"use client";
import {
  Download,
  HardDrive,
  RefreshCcw,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useWorkspace } from "./context";
import { PageTitle } from "./overview";

export function Settings() {
  const { name, records, show, saveName } = useWorkspace();
  const [value, setValue] = useState(name);
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ name, records }, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-feedback.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <PageTitle
        title="Settings"
        subtitle="Manage your student profile and feedback data."
        add={false}
      />
      <section className="card settings">
        <h2>
          <UserRound size={20} />
          Student profile
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = value.trim().replace(/\s+/g, " ");
            if (next) {
              saveName(next);
              setValue(next);
            }
          }}
        >
          <label>
            Display name
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={60}
              required
            />
          </label>
          <button
            className="btn primary"
            disabled={!value.trim() || value.trim() === name}
          >
            Save changes
          </button>
        </form>
      </section>
      <section className="card settings">
        <h2>
          <HardDrive size={20} />
          Local data
        </h2>
        <p>
          This browser holds {records.length} feedback{" "}
          {records.length === 1 ? "entry" : "entries"} and their task history.
          Your data stays on this device. Clearing site data removes your
          changes.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="btn" onClick={download}>
            <Download size={16} />
            Download data
          </button>
          <button className="btn" onClick={() => show({ type: "reset" })}>
            <RefreshCcw size={16} />
            Restore samples
          </button>
          <button
            className="btn caution"
            onClick={() => show({ type: "clear" })}
            disabled={!records.length}
          >
            <Trash2 size={16} />
            Clear feedback
          </button>
        </div>
      </section>
    </>
  );
}
