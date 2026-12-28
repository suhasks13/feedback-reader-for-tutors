import { createContext, useContext } from "react";
import type { Draft, StudentData, Status, Assignment } from "@/lib/feedback";

export type Panel =
  | { type: "detail" | "editor"; id: string }
  | {
      type:
        | "add"
        | "help"
        | "search"
        | "menu"
        | "notifications"
        | "clear"
        | "reset";
    };
export interface WorkspaceState extends StudentData {
  view: (id: string) => void;
  show: (panel: Panel | null) => void;
  update: (id: string, status: Status) => void;
  edit: (id: string) => void;
  writeAssignment: (id: string, assignment: Assignment) => void;
  storageWarning: string;
  add: (draft: Draft) => void;
  saveName: (name: string) => void;
  reset: (samples: boolean) => void;
  notify: (message: string) => void;
}
export const WorkspaceContext = createContext<WorkspaceState | null>(null);
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("Missing workspace");
  return context;
}
