"use client";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  RotateCcw,
  Search,
  SearchX,
} from "lucide-react";
import {
  formatDay,
  getSubjects,
  matches,
  orderedTasks,
  priorities,
  sources,
  statuses,
  taskFor,
  type Feedback,
} from "@/lib/feedback";
import { useWorkspace } from "./context";
import { AddButton, PageTitle } from "./overview";
import { Empty, PriorityTag, SourceTag, StatusTag, SubjectIcon } from "./ui";

function FeedbackCard({ r }: { r: Feedback }) {
  const { view } = useWorkspace();
  return (
    <button className="card feedback-card" onClick={() => view(r.id)}>
      <span className="flex items-center gap-3">
        <SubjectIcon name={r.subject} />
        <span className="flex-1 min-w-0">
          <b>{r.title}</b>
          <span className="muted block text-[13px] mt-1">{r.subject}</span>
        </span>
        <ChevronRight className="row-end" size={18} />
      </span>
      <span className="original line-clamp-3">{r.comment}</span>
      <span className="flex items-center flex-wrap gap-2.5">
        <SourceTag source={r.source} />
        <PriorityTag level={r.priority} />
      </span>
      <span className="feedback-foot">
        <StatusTag status={r.status} />
        <time>{formatDay(r.date)}</time>
      </span>
    </button>
  );
}

function TaskCard({ r }: { r: Feedback }) {
  const { view, update, edit } = useWorkspace();
  const task = taskFor(r);
  const done = r.status === "Completed";
  return (
    <article className="card task-card">
      <div className="flex gap-3 items-center flex-wrap">
        <StatusTag status={r.status} />
        <PriorityTag level={r.priority} />
        <span className="muted">{r.subject}</span>
      </div>
      <h2>{task.action}</h2>
      <p>{task.suggestion}</p>
      <div className="task-actions">
        <button className="origin" onClick={() => view(r.id)}>
          <SourceTag source={r.source} />
          <span>{r.title}</span>
          <ArrowUpRight size={16} />
        </button>
        <div className="flex items-center gap-3 flex-wrap">
          {!done && (
            <button className="text-link" onClick={() => edit(r.id)}>
              {r.status === "Pending" ? "Start task" : "Continue task"}
            </button>
          )}
          {(done || !r.assignment?.original.trim()) && (
            <button
              className="btn"
              onClick={() => update(r.id, done ? "Pending" : "Completed")}
            >
              {done ? (
                <>
                  <RotateCcw size={16} />
                  Reopen task
                </>
              ) : (
                <>
                  <Check size={16} />
                  Mark as completed
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function Collection({ plan = false }: { plan?: boolean }) {
  const params = useSearchParams();
  return <Filtered key={params.toString()} plan={plan} />;
}

function Filtered({ plan }: { plan: boolean }) {
  const { records } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(() =>
    Object.fromEntries(params),
  );
  const config = [
    ["source", "All sources", sources],
    ["priority", "All priorities", priorities],
    ["subject", "All subjects", getSubjects(records)],
    ["status", "All statuses", ["open", ...statuses]],
  ] as const;
  const items = (plan ? orderedTasks(records) : records).filter(
    (r) =>
      (matches(r, query) ||
        (plan &&
          taskFor(r)
            .action.toLowerCase()
            .includes(query.trim().toLowerCase()))) &&
      config.every(
        ([key]) =>
          !filters[key] ||
          (key === "status" && filters[key] === "open"
            ? r.status !== "Completed"
            : r[key] === filters[key]),
      ),
  );
  const active = config.some(([key]) => filters[key]) || !!query;
  function clear() {
    setQuery("");
    setFilters({});
    if (params.size) router.replace(pathname, { scroll: false });
  }
  return (
    <>
      <PageTitle
        title={plan ? "Action Plan" : "All Feedback"}
        subtitle={
          plan
            ? "Work through your tasks, starting with the highest priority."
            : "Find tutor comments and review suggested improvements."
        }
      />
      {!!records.length && (
        <>
          <div className="filters">
            <label className="input-search">
              <Search size={18} />
              <input
                aria-label={plan ? "Search tasks" : "Filter feedback"}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={plan ? "Search tasks…" : "Search feedback…"}
              />
            </label>
            {config.map(([key, label, values]) => (
              <select
                className={filters[key] ? "selected" : ""}
                key={key}
                value={filters[key] || ""}
                aria-label={"Filter by " + key}
                onChange={(e) =>
                  setFilters({ ...filters, [key]: e.target.value })
                }
              >
                <option value="">{label}</option>
                {values.map((v) => (
                  <option key={v} value={v}>
                    {v === "open" && key === "status" ? "All unfinished" : v}
                  </option>
                ))}
              </select>
            ))}
          </div>
          <div className="result-count">
            <span>
              {items.length}{" "}
              {plan
                ? items.length === 1
                  ? "task"
                  : "tasks"
                : items.length === 1
                  ? "entry"
                  : "entries"}
            </span>
            {active && (
              <button className="text-link" onClick={clear}>
                Clear filters
              </button>
            )}
          </div>
        </>
      )}
      {!records.length ? (
        <section className="card">
          <Empty
            title={plan ? "No tasks yet" : "No feedback yet"}
            body="Add a tutor comment to create your first task."
          >
            <AddButton />
          </Empty>
        </section>
      ) : !items.length ? (
        <section className="card">
          <Empty
            title="No matches found"
            body="Try another search or remove your filters."
            icon={SearchX}
          >
            <button className="btn" onClick={clear}>
              Clear all filters
            </button>
          </Empty>
        </section>
      ) : (
        <div className={plan ? "grid gap-4" : "feedback-grid"}>
          {items.map((r) =>
            plan ? (
              <TaskCard key={r.id} r={r} />
            ) : (
              <FeedbackCard key={r.id} r={r} />
            ),
          )}
        </div>
      )}
    </>
  );
}
