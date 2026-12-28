"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MessagesSquare,
  ListChecks,
  ChartNoAxesColumn,
  Settings,
  CircleHelp,
  Search,
  ChevronDown,
  Menu,
  Bell,
  X,
  CheckCircle2,
  Lightbulb,
  PanelLeft,
  UserRound,
} from "lucide-react";
import { demoData } from "@/lib/sample";
import {
  getSubjects,
  isStudentData,
  statistics,
  withStatus,
  type StudentData,
} from "@/lib/feedback";
import {
  WorkspaceContext,
  useWorkspace,
  type Panel,
  type WorkspaceState,
} from "./context";
import { subjectStyle, Modal } from "./ui";
import { Panels } from "./panels";

const key = "feedback-reader:v1";
const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/feedback", "All Feedback", MessagesSquare],
  ["/plan", "Action Plan", ListChecks],
  ["/progress", "Progress", ChartNoAxesColumn],
  ["/settings", "Settings", Settings],
] as const;

function Navigation() {
  const path = usePathname();
  const { records, show } = useWorkspace();
  const subjects = getSubjects(records);
  const open = statistics(records).open;
  const close = () => show(null);
  return (
    <div className="navigation">
      <Link href="/" onClick={close} className="brand">
        <Image width={40} height={40} alt="" src="/icon.svg" unoptimized />
        <span>
          Feedback Reader<small>for Tutors</small>
        </span>
      </Link>
      <nav aria-label="Workspace">
        {links.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            onClick={close}
            className="nav-link"
            aria-current={path === href ? "page" : undefined}
          >
            <Icon size={20} />
            <span>{label}</span>
            {href === "/plan" && open > 0 && <small>{open}</small>}
          </Link>
        ))}
      </nav>
      {!!subjects.length && (
        <div className="subjects">
          <h2>My subjects</h2>
          {subjects.map((subject) => (
            <Link
              key={subject}
              href={{ pathname: "/feedback", query: { subject } }}
              onClick={close}
              className="nav-subject"
            >
              <i className={subjectStyle(subject)[1]} />
              <span className="truncate">{subject}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="nav-bottom">
        <aside className="tip">
          <h3 className="flex items-center gap-2">
            <Lightbulb size={17} />
            Study tip
          </h3>
          <p>
            Read your revised work aloud to catch mistakes you might miss on
            screen.
          </p>
        </aside>
        <button className="nav-link" onClick={() => show({ type: "help" })}>
          <CircleHelp size={19} />
          Help center
        </button>
      </div>
    </div>
  );
}

function Header({
  collapse,
  collapsed,
  unread,
  markSeen,
}: {
  collapse: () => void;
  collapsed: boolean;
  unread: boolean;
  markSeen: () => void;
}) {
  const { name, show } = useWorkspace();
  const [menu, setMenu] = useState(false);
  const profile = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function outside(e: Event) {
      if (!profile.current?.contains(e.target as Node)) setMenu(false);
    }
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) {
          setMenu(false);
          show({ type: "search" });
        }
      }
    }
    window.addEventListener("keydown", keys);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("pointerdown", outside);
    };
  }, [show]);
  return (
    <header className="topbar">
      <button
        className="icon-button mobile-menu"
        aria-label="Open navigation"
        onClick={() => show({ type: "menu" })}
      >
        <Menu size={23} />
      </button>
      <button
        className="icon-button sidebar-toggle"
        aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
        onClick={collapse}
      >
        <PanelLeft size={20} />
      </button>
      <span className="bar-divider" />
      <button
        className="search-trigger"
        onClick={() => show({ type: "search" })}
        aria-label="Search feedback"
      >
        <Search size={18} />
        <span>Search feedback...</span>
        <kbd>Ctrl K</kbd>
      </button>
      <div className="flex-1" />
      <button
        className="icon-button relative"
        aria-label={unread ? "Notifications, unread" : "Notifications"}
        onClick={markSeen}
      >
        <Bell size={21} />
        {unread && <i className="unread" />}
      </button>
      <span className="bar-divider profile-divider" />
      <div className="relative" ref={profile}>
        <button
          className="profile"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-label="Student menu"
        >
          <span className="avatar">
            {name
              .split(/\s+/)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase()}
          </span>
          <span className="student">
            <b className="truncate">{name}</b>
            <small>Student</small>
          </span>
          <ChevronDown className="profile-arrow" size={16} />
        </button>
        {menu && (
          <div className="dropdown card">
            <Link href="/settings" onClick={() => setMenu(false)}>
              <UserRound size={16} />
              Profile settings
            </Link>
            <button
              onClick={() => {
                setMenu(false);
                show({ type: "help" });
              }}
            >
              <CircleHelp size={16} />
              Help center
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export function Workspace({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudentData | null>(null);
  const [warning, setWarning] = useState("");
  const [panel, show] = useState<Panel | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    function load() {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) {
          const sample = demoData();
          localStorage.setItem(key, JSON.stringify(sample));
          setData(sample);
        } else {
          const parsed: unknown = JSON.parse(raw);
          if (!isStudentData(parsed)) throw new Error("Invalid saved data");
          setData(parsed);
        }
        setWarning("");
      } catch {
        setWarning(
          "Saved data is unavailable. Changes will only last until you reload.",
        );
        setData((prev) => prev ?? demoData());
      }
    }
    load();
    const sync = (e: StorageEvent) => {
      if (e.key === key || e.key === null) load();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  if (!data)
    return (
      <div role="status" className="loader">
        <span />
        Loading feedback…
      </div>
    );
  const { records } = data;
  function save(next: StudentData) {
    setData(next);
    if (warning) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setWarning(
        "Couldn't save to this browser. Changes will only last until you reload.",
      );
    }
  }
  function notify(message: string) {
    setToast({ message });
  }
  const state: WorkspaceState = {
    ...data,
    show,
    notify,
    view: (id) => show({ type: "detail", id }),
    add(draft) {
      const record = {
        ...draft,
        id:
          crypto.randomUUID?.() ??
          crypto.getRandomValues(new Uint32Array(4)).join("-"),
        status: "Pending" as const,
      };
      save({ ...data, records: [record, ...records] });
      show(null);
      notify("Feedback added to your action plan");
      router.push("/");
    },
    storageWarning: warning,
    edit(id) {
      const item = records.find((r) => r.id === id);
      if (item?.status === "Pending")
        save({
          ...data,
          records: records.map((r) =>
            r.id === id ? withStatus(r, "In Progress") : r,
          ),
        });
      setToast(null);
      show({ type: "editor", id });
    },
    writeAssignment(id, assignment) {
      save({
        ...data,
        records: records.map((r) =>
          r.id === id
            ? {
                ...(assignment.completion ? withStatus(r, "Completed") : r),
                assignment,
              }
            : r,
        ),
      });
      if (assignment.completion) {
        show(null);
        notify("Task completed · Progress updated");
      }
    },
    update(id, status) {
      if (
        status === "Completed" &&
        records.find((r) => r.id === id)?.assignment?.original.trim()
      ) {
        state.edit(id);
        return;
      }
      save({
        ...data,
        records: records.map((r) => (r.id === id ? withStatus(r, status) : r)),
      });
      show(null);
      notify(
        status === "Completed"
          ? "Task completed · Progress updated"
          : status === "Pending"
            ? "Task reopened"
            : "Task started",
      );
    },
    saveName(name) {
      save({ ...data, name });
      notify("Profile saved");
    },
    reset(samples) {
      save({
        ...data,
        records: samples ? demoData().records : [],
        lastSeen: undefined,
      });
      show(null);
      notify(samples ? "Sample feedback restored" : "Feedback cleared");
      router.push("/");
    },
  };
  return (
    <WorkspaceContext.Provider value={state}>
      <div className={"shell" + (collapsed ? " collapsed" : "")}>
        <aside className="sidebar">
          <Navigation />
        </aside>
        <div className="stage">
          <Header
            collapse={() => setCollapsed(!collapsed)}
            collapsed={collapsed}
            unread={!!records.length && records[0].id !== data.lastSeen}
            markSeen={() => {
              save({ ...data, lastSeen: records[0]?.id });
              show({ type: "notifications" });
            }}
          />
          <main>
            {warning && (
              <p className="alert" role="alert">
                {warning}
              </p>
            )}
            {children}
          </main>
        </div>
      </div>
      {panel?.type === "menu" ? (
        <Modal title="Navigation" close={() => show(null)} nav>
          <Navigation />
        </Modal>
      ) : (
        panel && <Panels panel={panel} key={panel.type} />
      )}
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={18} />
          {toast.message}
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}
