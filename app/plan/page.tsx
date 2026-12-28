import { Suspense } from "react";
import { Collection } from "@/components/collection";
export const metadata = { title: "Action Plan" };
export default function ActionPlan() {
  return (
    <Suspense>
      <Collection plan />
    </Suspense>
  );
}
