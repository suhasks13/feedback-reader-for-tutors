"use client";
import Link from "next/link";
import { History } from "lucide-react";
import { getSubjects, statistics } from "@/lib/feedback";
import { useWorkspace } from "./context";
import { Completion, PageTitle, Stats } from "./overview";
import { Empty, Records, subjectStyle } from "./ui";

export function Progress() {
  const { records, view } = useWorkspace();
  const done = records
    .filter((r) => r.completedAt)
    .sort((a, b) => Date.parse(b.completedAt!) - Date.parse(a.completedAt!));
  return (
    <>
      <PageTitle
        title="Progress"
        subtitle="See what you’ve completed and where to focus next."
      />
      <Stats />
      <div className="overview">
        <section className="card breakdown">
          <h2>Progress by subject</h2>
          {getSubjects(records).map((name) => {
            const { done, total, percent } = statistics(
              records.filter((r) => r.subject === name),
            );
            return (
              <Link
                href={{ pathname: "/feedback", query: { subject: name } }}
                key={name}
                className={subjectStyle(name)[1]}
              >
                <span className="flex items-center justify-between gap-2">
                  <b>{name}</b>
                  <small>
                    {done} of {total} · {percent}%
                  </small>
                </span>
                <span className="track">
                  <span style={{ width: percent + "%" }} />
                </span>
              </Link>
            );
          })}
          {!records.length && (
            <Empty
              title="No subjects yet"
              body="Add feedback to see your progress by subject."
            />
          )}
        </section>
        <Completion />
      </div>
      <section className="card recent">
        <div className="section-title">
          <h2>Completed task history</h2>
          <span className="muted">{done.length} completed</span>
        </div>
        {done.length ? (
          <Records records={done} view={view} history />
        ) : (
          <Empty
            icon={History}
            title="No completed tasks yet"
            body="Your completed tasks will appear here, newest first."
          >
            <Link className="btn" href="/plan">
              Open action plan
            </Link>
          </Empty>
        )}
      </section>
    </>
  );
}
