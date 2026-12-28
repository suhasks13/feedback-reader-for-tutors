import { createContext, useContext } from "react";
import type { Draft, StudentData, Status } from "@/lib/feedback";

export type Panel =
  | { type: "detail"; id: string }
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
  update: (id: string, status: Status, open?: boolean) => void;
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
