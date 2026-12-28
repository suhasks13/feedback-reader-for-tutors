import {
  BookOpen,
  Calculator,
  CodeXml,
  Atom,
  NotebookPen,
  ClipboardList,
  FilePenLine,
  CircleCheck,
  CircleDashed,
  CircleDot,
  ChevronRight,
  Inbox,
  NotebookText,
  GraduationCap,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import {
  formatDay,
  taskFor,
  type Feedback,
  type Priority,
  type Source,
  type Status,
} from "@/lib/feedback";

const subjects = new Map<string, [LucideIcon, string]>([
  ["english", [BookOpen, "violet"]],
  ["mathematics", [Calculator, "blue"]],
  ["computer science", [CodeXml, "teal"]],
  ["physics", [Atom, "orange"]],
]);
export function subjectStyle(subject: string): [LucideIcon, string] {
  return (
    subjects.get(subject.toLowerCase()) ?? [
      GraduationCap,
      ["pink", "blue", "violet", "teal", "orange"][subject.length % 5],
    ]
  );
}
export function SubjectIcon({ name }: { name: string }) {
  const [Icon, tone] = subjectStyle(name);
  return (
    <span className={"tile " + tone}>
      <Icon size={19} />
    </span>
  );
}
export function SourceTag({ source }: { source: Source }) {
  const Icon = {
    "Tutor Notes": NotebookPen,
    Rubric: ClipboardList,
    Revision: FilePenLine,
    "Class Notes": NotebookText,
  }[source];
  return (
    <span className="source inline-flex items-center gap-1.5">
      <Icon size={16} />
      {source}
    </span>
  );
}
export function PriorityTag({
  level,
  long,
}: {
  level: Priority;
  long?: boolean;
}) {
  return (
    <span className={"priority " + level.toLowerCase()}>
      <i />
      {level}
      {long && " priority"}
    </span>
  );
}
export function StatusTag({ status }: { status: Status }) {
  const Icon = {
    Pending: CircleDashed,
    Completed: CircleCheck,
    "In Progress": CircleDot,
  }[status];
  return (
    <span className={"status " + status.split(" ")[0].toLowerCase()}>
      <Icon size={15} />
      {status}
    </span>
  );
}
export function RecordRow({
  item,
  open,
  history = false,
}: {
  item: Feedback;
  open: () => void;
  history?: boolean;
}) {
  return (
    <button onClick={open} className="record-row record-grid">
      <span className="flex gap-3 items-center min-w-0">
        <SubjectIcon name={item.subject} />
        <span className="min-w-0">
          <b
            className="block truncate"
            title={history ? taskFor(item).action : item.title}
          >
            {history ? taskFor(item).action : item.title}
          </b>
          {history && (
            <small className="history-title block truncate">{item.title}</small>
          )}
          <span className="small-meta">
            {item.subject}
            <span className="mobile-source"> · {item.source}</span>
          </span>
        </span>
      </span>
      <span className="col-subject truncate">{item.subject}</span>
      <SourceTag source={item.source} />
      <PriorityTag level={item.priority} />
      <StatusTag status={item.status} />
      <time>
        {history && item.completedAt
          ? new Date(item.completedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : formatDay(item.date)}
      </time>
      <ChevronRight className="row-end" size={17} />
    </button>
  );
}
export function Records({
  records,
  view,
  history = false,
}: {
  records: Feedback[];
  view: (id: string) => void;
  history?: boolean;
}) {
  return (
    <div>
      <div className="record-head record-grid">
        <span>{history ? "Task" : "Feedback"}</span>
        <span className="col-subject">Subject</span>
        <span className="source">Source</span>
        <span className="priority-label">Priority</span>
        <span>Status</span>
        <span className="date-label">
          {history ? "Completed" : "Date received"}
        </span>
      </div>
      {records.map((item) => (
        <RecordRow
          key={item.id}
          item={item}
          open={() => view(item.id)}
          history={history}
        />
      ))}
    </div>
  );
}
export function Empty({
  title,
  body,
  children,
  icon: Icon = Inbox,
}: {
  title: string;
  body: string;
  children?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="empty">
      <span className="tile violet">
        <Icon size={25} />
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
      {children}
    </div>
  );
}

export function Modal({
  title,
  close,
  children,
  compact = false,
  nav = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  compact?: boolean;
  nav?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = before;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={nav ? "drawer" : compact ? "compact" : ""}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-header">
          <h2>{title}</h2>
          <button
            aria-label="Close dialog"
            className="icon-button"
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
