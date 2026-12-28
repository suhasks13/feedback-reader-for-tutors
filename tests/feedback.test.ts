import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isStudentData,
  matches,
  recommended,
  statistics,
  taskFor,
  validDay,
  withStatus,
} from "../lib/feedback";
import { demoData } from "../lib/sample";

const sample = demoData(new Date(2026, 3, 3, 10));
const { records } = sample;
test("the demo starts with one oldest high priority recommendation", () => {
  assert.equal(isStudentData(sample), true);
  assert.deepEqual(statistics(records), {
    total: 12,
    open: 5,
    done: 7,
    high: 2,
    percent: 58,
  });
  assert.equal(recommended(records)?.title, "Improve grammar");
  assert.equal(recommended([...records].reverse())?.title, "Improve grammar");
});
test("in-progress work remains eligible until completed", () => {
  const started = records.map((r) =>
    r.id === recommended(records)?.id ? withStatus(r, "In Progress") : r,
  );
  assert.equal(recommended(started)?.title, "Improve grammar");
  const finished = started.map((r) =>
    r.id === recommended(started)?.id ? withStatus(r, "Completed") : r,
  );
  assert.equal(recommended(finished)?.title, "Explain calculations");
  assert.equal(statistics(finished).percent, 67);
  assert.equal(statistics(finished).high, 1);
  assert.ok(finished[3].completedAt);
  assert.equal(withStatus(finished[3], "Pending").completedAt, undefined);
});
test("high beats older low priority and first added wins tied dates", () => {
  const older = { ...records[3], priority: "Low" as const, date: "2025-01-01" };
  const earlier = { ...records[0], priority: "High" as const };
  const later = { ...earlier, id: "later" };
  assert.equal(recommended([later, earlier, older]), earlier);
});
test("zero and all-complete states have no recommendation", () => {
  assert.equal(recommended([]), undefined);
  assert.equal(statistics([]).percent, 0);
  const done = records.map((r) => withStatus(r, "Completed"));
  assert.equal(recommended(done), undefined);
  assert.equal(statistics(done).percent, 100);
});
test("keyword suggestions preserve the input and cover unfamiliar comments", () => {
  const comment = "  Your essay needs more supporting examples.\n   ";
  const item = { title: "Writing", comment, subject: "English" };
  assert.equal(
    taskFor(item).action,
    "Add two relevant examples to paragraph two",
  );
  assert.equal(item.comment, comment);
  assert.match(
    taskFor({ ...item, comment: "Improve grammar and sentence structure." })
      .action,
    /first two paragraphs/,
  );
  assert.match(taskFor({ ...item, comment: "Try again." }).action, /Writing/);
  assert.equal(matches(records[0], "  SUPPORT YOUR  "), true);
});
test("invalid dates, duplicates and malformed stored records are rejected", () => {
  assert.ok(validDay("2024-02-29"));
  assert.equal(validDay("2025-02-29"), false);
  assert.equal(
    isStudentData({ ...sample, records: [records[0], records[0]] }),
    false,
  );
  assert.equal(isStudentData({ ...sample, records: [{ id: 5 }] }), false);
  assert.equal(isStudentData({ ...sample, records: [] }), true);
});

test("a later keyword or a substring does not overshadow the actual request", () => {
  const base = { title: "Essay", subject: "History" };
  assert.match(
    taskFor({
      ...base,
      comment: "Add supporting examples. Keep punctuation consistent.",
    }).action,
    /examples/,
  );
  assert.doesNotMatch(
    taskFor({
      ...base,
      comment: "Expand paragraph two with information from last week.",
    }).action,
    /graph|heading/,
  );
});
