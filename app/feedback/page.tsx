import { Suspense } from "react";
import { Collection } from "@/components/collection";
export const metadata = { title: "All Feedback" };
export default function AllFeedback() {
  return (
    <Suspense>
      <Collection />
    </Suspense>
  );
}
