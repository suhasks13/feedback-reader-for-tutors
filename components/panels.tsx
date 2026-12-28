import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  MessageSquareQuote,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import {
  formatDay,
  getSubjects,
  localDay,
  matches,
  priorities,
  sources,
  taskFor,
  validDay,
  type Feedback,
  type Priority,
  type Source,
} from "@/lib/feedback";
import { AssignmentEditor } from "./editor";
import { useWorkspace, type Panel } from "./context";
import {
  Empty,
  Modal,
  PriorityTag,
  SourceTag,
  StatusTag,
  SubjectIcon,
} from "./ui";

function AddFeedback() {
  const { add, records, show } = useWorkspace();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const subjects = getSubjects(records);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title")).trim();
    const comment = String(form.get("comment")); // Validate a trimmed copy only. Keep the text exactly as typed.
    const inputSubject = String(form.get("subject")).trim();
    const subject =
      subjects.find((s) => s.toLowerCase() === inputSubject.toLowerCase()) ??
      inputSubject;
    const source = form.get("source") as Source;
    const priority = form.get("priority") as Priority;
    const date = String(form.get("date"));
    const invalid: Record<string, string> = {};
    if (!title) invalid.title = "Enter a feedback title.";
    if (!comment.trim())
      invalid.comment = "Paste or enter the original comment.";
    if (!subject) invalid.subject = "Enter a subject.";
    if (!sources.includes(source)) invalid.source = "Choose a source.";
    if (!priorities.includes(priority)) invalid.priority = "Choose a priority.";
    if (!validDay(date) || date > localDay())
      invalid.date = "Use a valid date on or before today.";
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      event.currentTarget
        .querySelector<HTMLElement>('[name="' + Object.keys(invalid)[0] + '"]')
        ?.focus();
      return;
    }
    add({ title, comment, subject, priority, source, date });
  }
  function error(field: string) {
    return errors[field] ? <small role="alert">{errors[field]}</small> : null;
  }
  return (
    <form
      onSubmit={submit}
      onChange={(event) => {
        const name = event.target.getAttribute("name") ?? "";
        if (errors[name]) setErrors({ ...errors, [name]: "" });
      }}
      noValidate
      className="feedback-form"
    >
      <label>
        Feedback title
        <input
          name="title"
          placeholder="e.g. Improve grammar"
          maxLength={100}
          required
          aria-invalid={!!errors.title}
        />
        {error("title")}
      </label>
      <label>
        Original tutor comment
        <textarea
          name="comment"
          rows={4}
          placeholder="Paste your tutor’s exact words here…"
          required
          aria-invalid={!!errors.comment}
        />
        {error("comment")}
      </label>
      <div className="form-grid">
        <label>
          Subject
          <input
            name="subject"
            list="subjects"
            placeholder="Type or select a subject"
            maxLength={60}
            required
            aria-invalid={!!errors.subject}
          />
          {error("subject")}
        </label>
        <datalist id="subjects">
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </datalist>
        <label>
          Source type
          <select
            name="source"
            defaultValue=""
            required
            aria-invalid={!!errors.source}
          >
            <option value="" disabled>
              Select source
            </option>
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {error("source")}
        </label>
        <label>
          Priority
          <select name="priority" defaultValue="Medium" required>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          {error("priority")}
        </label>
        <label>
          Date received
          <input
            name="date"
            type="date"
            defaultValue={localDay()}
            max={localDay()}
            required
            aria-invalid={!!errors.date}
          />
          {error("date")}
        </label>
      </div>
      <div className="actions">
        <button className="btn" type="button" onClick={() => show(null)}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          Add feedback
          <ArrowRight size={17} />
        </button>
      </div>
    </form>
  );
}

function Details({ item: r }: { item: Feedback }) {
  const { update, edit } = useWorkspace();
  const task = taskFor(r);
  const done = r.status === "Completed";
  return (
    <div className="details">
      <div className="flex gap-3 items-center">
        <SubjectIcon name={r.subject} />
        <h2>{r.title}</h2>
      </div>
      <div className="detail-tags">
        <span>{r.subject}</span>
        <SourceTag source={r.source} />
        <PriorityTag level={r.priority} />
        <time>{formatDay(r.date)}</time>
      </div>
      <section>
        <h3>
          <MessageSquareQuote size={17} />
          Original tutor comment
        </h3>
        <blockquote>{r.comment}</blockquote>
      </section>
      <section>
        <h3>What this means</h3>
        <p>{task.explanation}</p>
      </section>
      <section>
        <h3>Suggested improvement</h3>
        <p>{task.suggestion}</p>
      </section>
      <section className="task-box">
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <h3>
            <Sparkles size={16} />
            Your action task
          </h3>
          <StatusTag status={r.status} />
        </div>
        <strong>{task.action}</strong>
      </section>
      <div className="actions">
        {r.status === "In Progress" && (
          <button className="text-link" onClick={() => update(r.id, "Pending")}>
            Move to pending
          </button>
        )}
        {done && r.assignment?.revision !== undefined && (
          <button className="btn" onClick={() => edit(r.id)}>
            View assignment
          </button>
        )}
        {(done || !r.assignment?.original.trim()) && (
          <button
            className="btn"
            onClick={() => update(r.id, done ? "Pending" : "Completed")}
          >
            {done ? (
              <>
                <RotateCcw size={17} />
                Reopen task
              </>
            ) : (
              <>
                <Check size={17} />
                Mark as completed
              </>
            )}
          </button>
        )}
        {!done && (
          <button className="btn primary" onClick={() => edit(r.id)}>
            {r.status === "Pending" ? "Start task" : "Continue task"}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

function QuickList({ search }: { search: boolean }) {
  const { records, view } = useWorkspace();
  const [query, setQuery] = useState("");
  const items = search
    ? records.filter((r) => matches(r, query))
    : records.slice(0, 5);
  return (
    <>
      {search ? (
        <label className="input-search">
          <Search size={18} />
          <input
            autoFocus
            type="search"
            placeholder="Search by title, comment or subject…"
            aria-label="Search all feedback"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && items.length) view(items[0].id);
            }}
          />
        </label>
      ) : (
        <p className="muted">Recently added feedback</p>
      )}
      <div className="quick-list">
        {items.map((r) => (
          <button key={r.id} onClick={() => view(r.id)}>
            <SubjectIcon name={r.subject} />
            <span className="min-w-0 flex-1">
              <b className="block truncate">{r.title}</b>
              <small className="block truncate">
                {r.source} · {r.subject} · {formatDay(r.date)}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
        {!items.length && (
          <Empty
            title={query ? "No matches" : "Nothing here yet"}
            body={
              query
                ? "Try a different keyword."
                : "New feedback will appear here."
            }
          />
        )}
      </div>
    </>
  );
}

export function Panels({ panel }: { panel: Panel }) {
  const { records, show, reset } = useWorkspace();
  const close = () => show(null);
  switch (panel.type) {
    case "add":
      return (
        <Modal title="Add feedback" close={close}>
          <AddFeedback />
        </Modal>
      );
    case "editor": {
      const item = records.find((r) => r.id === panel.id);
      return (
        <Modal title="Assignment editor" close={close}>
          {item ? (
            <AssignmentEditor key={item.id} item={item} />
          ) : (
            <Empty
              title="Task removed"
              body="This task is no longer available."
            />
          )}
        </Modal>
      );
    }
    case "detail": {
      const item = records.find((r) => r.id === panel.id);
      return (
        <Modal title="Feedback details" close={close}>
          {item ? (
            <Details item={item} />
          ) : (
            <Empty
              title="Feedback unavailable"
              body="This entry has been removed."
            />
          )}
        </Modal>
      );
    }
    case "search":
    case "notifications":
      return (
        <Modal
          title={panel.type === "search" ? "Search feedback" : "Notifications"}
          close={close}
        >
          <QuickList search={panel.type === "search"} />
        </Modal>
      );
    case "help":
      return (
        <Modal title="Help center" close={close}>
          <div className="details">
            <section>
              <h3>
                <MessageSquareQuote size={17} />
                Save a comment
              </h3>
              <p>
                Use Add feedback to record your tutor’s exact words and the date
                received. Choose an existing subject or type a new one.
              </p>
            </section>
            <section>
              <h3>
                <Sparkles size={17} />
                Find your next action
              </h3>
              <p>
                The dashboard picks your highest-priority unfinished task,
                oldest first. Suggestions come from local keyword rules. Always
                check the tutor’s original feedback.
              </p>
            </section>
            <section>
              <h3>
                <ClipboardCheck size={17} />
                Track your work
              </h3>
              <p>
                Choose Start task, paste the original and select Start editing.
                The editor checks your changes locally. Review the results, then
                mark the task as completed. You can reopen it from Progress.
              </p>
            </section>
            <section>
              <h3>
                <CheckCircle2 size={17} />
                Keep your data
              </h3>
              <p>
                Data stays in this browser on this device. Download a copy from
                Settings before clearing browser data.
              </p>
            </section>
          </div>
        </Modal>
      );
    case "reset":
    case "clear": {
      const restoring = panel.type === "reset";
      return (
        <Modal
          title={restoring ? "Restore sample feedback?" : "Clear all feedback?"}
          close={close}
          compact
        >
          <p className="muted">
            This will permanently remove all {records.length} feedback entries,
            assignment drafts and their task history from this browser.
            {restoring && " The 12 sample entries will replace them."} You can
            download a copy in Settings first.
          </p>
          <div className="actions">
            <button className="btn" onClick={close}>
              Cancel
            </button>
            <button className="btn danger" onClick={() => reset(restoring)}>
              {restoring ? "Restore samples" : "Clear all feedback"}
            </button>
          </div>
        </Modal>
      );
    }
    default:
      return null;
  }
}
