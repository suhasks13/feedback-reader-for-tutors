"use client";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCheck,
  CircleCheck,
  Clock3,
  Flag,
  MessagesSquare,
  Plus,
  Sparkles,
} from "lucide-react";
import { recommended, statistics, taskFor } from "@/lib/feedback";
import { useWorkspace } from "./context";
import { Empty, PriorityTag, Records, SourceTag } from "./ui";

export function AddButton() {
  const { show } = useWorkspace();
  return (
    <button
      className="btn primary add-btn"
      onClick={() => show({ type: "add" })}
    >
      <Plus size={19} />
      Add feedback
    </button>
  );
}

export function PageTitle({
  title,
  subtitle,
  add = true,
}: {
  title: string;
  subtitle: string;
  add?: boolean;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {add && <AddButton />}
    </div>
  );
}

export function Stats() {
  const { records } = useWorkspace();
  const { total, open, done, high } = statistics(records);
  const values = [
    ["Total feedback", total, MessagesSquare, "violet", "/feedback"],
    ["Pending tasks", open, Clock3, "orange", "/plan?status=open"],
    ["Completed tasks", done, CircleCheck, "teal", "/plan?status=Completed"],
    ["High priority", high, Flag, "red", "/plan?status=open&priority=High"],
  ] as const;
  return (
    <div className="stats">
      {values.map(([label, value, Icon, tone, href]) => (
        <Link href={href} key={label} className="card stat">
          <span className={"tile " + tone}>
            <Icon size={24} />
          </span>
          <span>
            <span className="stat-label">{label}</span>
            <strong>{value}</strong>
          </span>
        </Link>
      ))}
    </div>
  );
}

function Recommendation() {
  const { records, view, update } = useWorkspace();
  const r = recommended(records);
  return (
    <section className="card recommendation">
      <div className="art">
        <Image
          alt=""
          width={560}
          height={449}
          src="/books.webp"
          unoptimized
          priority
        />
      </div>
      <div className="rec-body">
        <h2>
          <Sparkles size={19} />
          Recommended next action
        </h2>
        {r ? (
          <>
            <h3>{taskFor(r).action}</h3>
            <div className="rec-meta">
              <span className="inline-flex gap-1.5 items-center min-w-0">
                <BookOpen size={16} />
                <span className="truncate">{r.subject}</span>
              </span>
              <i />
              <SourceTag source={r.source} />
              <PriorityTag level={r.priority} long />
            </div>
            <div className="rec-controls">
              <button
                className="btn primary"
                onClick={() =>
                  r.status === "In Progress"
                    ? view(r.id)
                    : update(r.id, "In Progress", true)
                }
              >
                {r.status === "In Progress" ? "Continue task" : "Start task"}
                <ArrowRight size={17} />
              </button>
              <button className="text-link" onClick={() => view(r.id)}>
                View feedback
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>
              {records.length
                ? "You’re all caught up!"
                : "Add your first tutor comment"}
            </h3>
            <p className="muted">
              {records.length
                ? "Every task is complete. See what you’ve accomplished."
                : "Get a clear next step from your feedback."}
            </p>
            <div className="rec-controls">
              {records.length ? (
                <Link className="btn primary" href="/progress">
                  <CheckCheck size={18} />
                  View progress
                </Link>
              ) : (
                <AddButton />
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function Completion({ link = false }: { link?: boolean }) {
  const { records } = useWorkspace();
  const { total, done, percent } = statistics(records);
  return (
    <section className="card completion">
      <div className="section-title">
        <h2>Overall progress</h2>
        {link && (
          <Link
            className="icon-button"
            href="/progress"
            aria-label="View progress"
          >
            <ArrowUpRight size={19} />
          </Link>
        )}
      </div>
      <div
        className="completion-ring"
        role="img"
        aria-label={percent + "% complete"}
      >
        <svg viewBox="0 0 120 120" aria-hidden>
          <defs>
            <linearGradient id="progress" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#9271ff" />
              <stop offset="1" stopColor="#5041ec" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="53" stroke="#eeecfc" />
          <circle
            cx="60"
            cy="60"
            r="53"
            pathLength="100"
            stroke="url(#progress)"
            strokeLinecap="round"
            strokeDasharray={percent + " 100"}
            opacity={percent ? 1 : 0}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div>
          <b>{percent}%</b>
          <span>Complete</span>
        </div>
      </div>
      <p>
        <strong>
          {done} of {total}
        </strong>{" "}
        tasks completed
      </p>
    </section>
  );
}

export function Dashboard() {
  const { name, records, view } = useWorkspace();
  return (
    <>
      <PageTitle
        title={"Welcome back, " + name.split(" ")[0] + "!"}
        subtitle="Here’s an overview of your feedback and progress."
      />
      <Stats />
      <div className="overview">
        <Recommendation />
        <Completion link />
      </div>
      <section className="card recent">
        <div className="section-title">
          <h2>Recent feedback</h2>
          <Link className="text-link" href="/feedback">
            View all
            <ArrowRight size={16} />
          </Link>
        </div>
        {records.length ? (
          <Records records={records.slice(0, 5)} view={view} />
        ) : (
          <Empty
            title="No feedback yet"
            body="Your most recently added feedback will appear here."
          />
        )}
      </section>
    </>
  );
}
