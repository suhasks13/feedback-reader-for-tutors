import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Workspace } from "@/components/workspace";

export const metadata: Metadata = {
  title: {
    default: "Feedback Reader for Tutors",
    template: "%s · Feedback Reader for Tutors",
  },
  description:
    "Organize tutor feedback, choose one next step and track your revisions.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Workspace>{children}</Workspace>
      </body>
    </html>
  );
}
