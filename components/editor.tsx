import { useEffect, useMemo, useRef, useState } from "react";
import { diffWordsWithSpace } from "diff";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  CloudOff,
  Copy,
  Download,
  FilePenLine,
  HardDrive,
  Lightbulb,
  LoaderCircle,
  MessageSquareQuote,
  RotateCcw,
  ScanText,
  Sparkles,
} from "lucide-react";
import { criteriaFor, taskFor, type Feedback } from "@/lib/feedback";
import {
  extraFindings,
  verify,
  words,
  writingScope,
  type Finding,
  type GrammarReport,
} from "@/lib/verify";
import { SourceTag, StatusTag } from "./ui";
import { useWorkspace } from "./context";
import "./editor.css";

const samples: Record<string, string> = {
  "sample-0":
    "Daily reading helps students learn.\n\nReading builds vocabulary and improves focus.",
  "sample-1": "A rectangle is 6 m long and 4 m wide.\nArea = 24 m²",
  "sample-2":
    "Caching reduces repeated database queries. Indexes can speed up searches.",
  "sample-3":
    "She go to the library every morning. She have a favorite book.\n\nThey is reading together after school.",
  "sample-4":
    "## Introduction\nComputers  store information.\n\n\nRESULTS\nThe new method saves  space.",
  "sample-5":
    "Libraries support learning by providing free books. They also give students a quiet place to study.\n\nIn conclusion, libraries are good.",
};

type Tab = "Revision" | "Original" | "Changes";
type Scan = { start: string; end: string; report?: GrammarReport };
function mergeFindings(s: string, items: Finding[]) {
  return [
    ...items,
    ...extraFindings(s).filter(
      (i) => !items.some((l) => l.offset === i.offset),
    ),
  ].sort((a, b) => a.offset - b.offset);
}

function useGrammar(active: boolean, start: string, end: string) {
  const worker = useRef<Worker | null>(null);
  const request = useRef(0);
  const [scan, setScan] = useState<Scan>();
  useEffect(() => {
    if (!active) return;
    const id = ++request.current;
    let settled = false;
    function finish(report?: GrammarReport) {
      if (settled || id !== request.current) return;
      settled = true;
      setScan({ start, end, report });
    }
    const timer = window.setTimeout(
      () => {
        try {
          worker.current ??= new Worker(
            new URL("../lib/grammar.worker.ts", import.meta.url),
            { type: "module" },
          );
          const thread = worker.current;
          thread.onmessage = ({ data }) => {
            if (data.id !== id) return;
            if (data.failed) {
              finish();
              return;
            }
            finish({
              before: mergeFindings(start, data.before),
              after: mergeFindings(end, data.after),
            });
          };
          thread.onerror = () => finish();
          thread.postMessage({ original: start, revision: end, id });
        } catch {
          finish();
        }
      },
      start === end ? 0 : 380,
    );
    const timeout = window.setTimeout(() => finish(), 20000);
    return () => {
      settled = true;
      clearTimeout(timer);
      clearTimeout(timeout);
    };
  }, [active, start, end]);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  return active && scan?.start === start && scan.end === end ? scan : null;
}

function Changes({
  original,
  revision,
}: {
  original: string;
  revision: string;
}) {
  const changes = useMemo(
    () =>
      diffWordsWithSpace(original, revision, {
        timeout: 120,
        maxEditLength: 2400,
      }),
    [original, revision],
  );
  return (
    <div className="edit-changes" tabIndex={0}>
      {original === revision ? (
        "No edits yet. Make a correction in Revision to see it here."
      ) : !changes ? (
        <>
          <b>Original</b>
          <p>{original}</p>
          <b>Revision</b>
          <p>{revision}</p>
        </>
      ) : (
        changes.map((change, i) =>
          change.added ? (
            <ins key={i}>{change.value}</ins>
          ) : change.removed ? (
            <del key={i}>{change.value}</del>
          ) : (
            <span key={i}>{change.value}</span>
          ),
        )
      )}
    </div>
  );
}

export function AssignmentEditor({ item }: { item: Feedback }) {
  const { writeAssignment, show, storageWarning, update } = useWorkspace();
  const [tab, setTab] = useState<Tab>("Revision");
  const [confirm, setConfirm] = useState<"reset" | "manual" | null>(null);
  const [copy, setCopy] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const { original = "", revision, completion } = item.assignment ?? {};
  const editing = revision !== undefined;
  const text = revision ?? original;
  const done = item.status === "Completed";
  const task = taskFor(item);
  const isGrammar = criteriaFor(item).includes("grammar");
  const start = writingScope(original, item);
  const end = writingScope(text, item);
  const scan = useGrammar(isGrammar && editing, start, end);
  const pending = isGrammar && editing && !scan;
  const checks = useMemo(
    () => (editing ? verify(item, original, text, scan?.report) : []),
    [editing, item, original, text, scan],
  );
  const passed =
    !!text.trim() &&
    original.trim() !== text.trim() &&
    !!checks.length &&
    !pending &&
    checks.every((c) => c.state === "pass");
  const manual = checks.some((c) => c.state === "review");
  const revised =
    !!text.trim() && !!original.trim() && original.trim() !== text.trim();
  const current = tab === "Original" ? original : text;
  const issues = scan?.report?.after ?? [];
  const sample = samples[item.id];
  function change(value: string) {
    setConfirm(null);
    setCopy("");
    writeAssignment(
      item.id,
      editing ? { original, revision: value } : { original: value },
    );
  }
  function begin(value: string) {
    if (!value.trim()) return;
    writeAssignment(item.id, { original: value, revision: value });
    setTab("Revision");
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(0, 0);
    });
  }
  function focusIssue(issue: Finding, apply = false) {
    const offset = Array.from(text).slice(0, issue.offset).join("").length;
    if (text.slice(offset, offset + issue.issue.length) !== issue.issue) return;
    setTab("Revision");
    if (apply && issue.fix !== undefined)
      change(
        text.slice(0, offset) +
          issue.fix +
          text.slice(offset + issue.issue.length),
      );
    requestAnimationFrame(() => {
      const field = area.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(
        offset,
        offset + (apply ? (issue.fix ?? "") : issue.issue).length,
      );
      const fraction = text.slice(0, offset).split("\n").length;
      field.scrollTop = Math.max(
        0,
        (field.scrollHeight - field.clientHeight) *
          Math.max(
            offset / Math.max(1, text.length),
            (fraction - 1) / text.split("\n").length,
          ),
      );
    });
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy("Copied");
    } catch {
      setTab("Revision");
      requestAnimationFrame(() => area.current?.select());
      setCopy("Select Copy");
    }
    setTimeout(() => setCopy(""), 2000);
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "assignment-revision.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }
  function complete(mode: "checks" | "self") {
    if (
      !revised ||
      done ||
      !editing ||
      pending ||
      (mode === "checks" && !passed)
    )
      return;
    writeAssignment(item.id, { original, revision: text, completion: mode });
  }
  const status = done
    ? completion === "checks"
      ? "Completed after checks"
      : "Self-reviewed"
    : pending
      ? "Checking revision…"
      : passed
        ? "Checks passed"
        : !revised
          ? issues.length
            ? "Review suggestions"
            : "Ready for edits"
          : manual && !checks.some((c) => c.state === "todo")
            ? "Review needed"
            : "Needs work";
  return (
    <div className="assignment">
      <div className="edit-heading">
        <div>
          <div className="edit-meta">
            <span>{item.subject}</span>
            <SourceTag source={item.source} />
            <StatusTag status={item.status} />
          </div>
          <h2>{task.action}</h2>
        </div>
        {storageWarning ? (
          <span className="edit-warning" role="alert">
            <CloudOff size={15} />
            {editing
              ? "Unsaved · Download a copy"
              : "Only available until reload"}
          </span>
        ) : (
          <span className="edit-saved">
            <HardDrive size={15} />
            {item.assignment ? "Saved on this device" : "Only on this device"}
          </span>
        )}
      </div>
      <div className="edit-work">
        <section className="paper">
          <div className="paper-head">
            {editing ? (
              <div className="edit-tabs">
                {(["Revision", "Original", "Changes"] as const).map((t) => (
                  <button
                    key={t}
                    aria-pressed={t === tab}
                    onClick={() => {
                      setTab(t);
                      setConfirm(null);
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            ) : (
              <h3>
                <FilePenLine size={18} />
                Original assignment
              </h3>
            )}
            {editing ? (
              <div className="edit-tools">
                <button
                  className="icon-button"
                  title="Copy revision"
                  aria-label="Copy revision"
                  onClick={copyDraft}
                >
                  {copy || <Copy size={16} />}
                </button>
                <button
                  className="icon-button"
                  title="Download revision"
                  aria-label="Download revision"
                  onClick={download}
                >
                  <Download size={17} />
                </button>
              </div>
            ) : (
              sample &&
              !original && (
                <button onClick={() => begin(sample)} className="text-link">
                  Try an example
                </button>
              )
            )}
          </div>
          {editing && tab === "Changes" ? (
            <Changes original={original} revision={text} />
          ) : (
            <textarea
              key={tab}
              ref={area}
              className="edit-text"
              spellCheck={!isGrammar}
              aria-label={editing ? tab + " text" : "Original assignment"}
              placeholder={
                editing
                  ? "Write your revision here…"
                  : "Paste the assignment your tutor reviewed here…"
              }
              value={current}
              readOnly={done || tab === "Original"}
              onChange={(e) => change(e.target.value)}
            />
          )}
          <div className="paper-bottom">
            <span>{words(current).length} words</span>
            {editing && tab === "Changes" ? (
              <span>Green additions · Red deletions</span>
            ) : editing && tab === "Original" ? (
              <span>Read only</span>
            ) : editing && !done ? (
              <button onClick={() => setConfirm("reset")}>
                <RotateCcw size={13} />
                Replace original
              </button>
            ) : (
              <span>Plain text</span>
            )}
          </div>
        </section>
        <aside className="edit-guide">
          <section className="edit-note">
            <h3>
              <MessageSquareQuote size={17} />
              Tutor feedback
            </h3>
            <blockquote>{item.comment}</blockquote>
          </section>
          {!editing ? (
            <section className="edit-hint">
              <h3>
                <Lightbulb size={18} />
                What to change
              </h3>
              <p>{task.suggestion}</p>
              <div>
                <ScanText size={17} />
                We’ll keep the original and check your edits against this
                feedback as you type.
              </div>
            </section>
          ) : (
            <section className="check-card" aria-label="Feedback checks">
              <h3>
                <Sparkles size={16} />
                Feedback checks
              </h3>
              <div
                className={
                  "check-state " +
                  (done || passed
                    ? "good"
                    : pending || !revised
                      ? "waiting"
                      : "work")
                }
                role="status"
              >
                {pending && !done ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : done || passed ? (
                  <CheckCircle2 size={16} />
                ) : revised ? (
                  <CircleAlert size={16} />
                ) : (
                  <CircleDashed size={16} />
                )}
                {status}
              </div>
              {!pending &&
                checks.map((c) => (
                  <div key={c.label} className="check-line">
                    {c.state === "pass" ? (
                      <CheckCircle2 size={16} color="#078366" />
                    ) : c.state === "review" ? (
                      <CircleAlert size={16} color="#b76d10" />
                    ) : (
                      <CircleDashed size={16} />
                    )}
                    <div>
                      <strong>{c.label}</strong>
                      <p>{c.detail}</p>
                    </div>
                  </div>
                ))}
              {pending && (
                <p>
                  Checking English on your device. The first check may take a
                  moment.
                </p>
              )}
              {issues.slice(0, 5).map((issue, i) => (
                <div key={i} className="edit-finding">
                  <b>{issue.issue || "Punctuation"}</b>
                  <p>{issue.detail}</p>
                  {!done && (
                    <div className="flex flex-wrap gap-3">
                      <button
                        className="text-link"
                        onClick={() => focusIssue(issue)}
                      >
                        Find
                      </button>
                      {issue.fix !== undefined && (
                        <button
                          className="text-link"
                          onClick={() => focusIssue(issue, true)}
                        >
                          {issue.fix ? "Use “" + issue.fix + "”" : "Remove"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {issues.length > 5 && <p>Showing the first five suggestions.</p>}
              <small>
                Local checks can miss context. Review the meaning before you
                finish.
              </small>
            </section>
          )}
        </aside>
      </div>
      <footer className="edit-footer">
        {confirm ? (
          <>
            <p>
              {confirm === "reset"
                ? "Replace both drafts? This clears the saved text for this task."
                : "Confirm you reviewed the changes yourself. This task will be marked self-reviewed."}
            </p>
            <div>
              <button className="btn" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                className={
                  "btn " + (confirm === "reset" ? "danger" : "primary")
                }
                onClick={() => {
                  if (confirm === "manual") complete("self");
                  else {
                    writeAssignment(item.id, { original: "" });
                    setTab("Revision");
                    setConfirm(null);
                  }
                }}
              >
                {confirm === "reset" ? "Clear drafts" : "Confirm completion"}
              </button>
            </div>
          </>
        ) : done ? (
          <>
            <p>Reopen this task to make more changes.</p>
            <button className="btn" onClick={() => update(item.id, "Pending")}>
              Reopen task
            </button>
          </>
        ) : !editing ? (
          <>
            <p>Start editing to make changes in a separate copy.</p>
            <button
              className="btn primary"
              disabled={!original.trim()}
              onClick={() => begin(original)}
            >
              Start editing
              <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => show(null)}>
              {storageWarning ? "Close" : "Save & close"}
            </button>
            <div>
              {!passed && revised && !pending && (
                <button
                  className="text-link"
                  onClick={() => setConfirm("manual")}
                >
                  Review manually
                </button>
              )}
              <button
                className="btn primary"
                disabled={!passed}
                onClick={() => complete("checks")}
              >
                <Check size={17} />
                Mark as completed
              </button>
            </div>
          </>
        )}
      </footer>
    </div>
  );
}
