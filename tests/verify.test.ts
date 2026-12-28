import { test } from "node:test";
import assert from "node:assert/strict";
import { verify, extraFindings, writingScope, type Check } from "../lib/verify";
import { demoData } from "../lib/sample";
import { taskFor, isStudentData } from "../lib/feedback";

const { records } = demoData();
const [examples, calc, refs, grammar, formatting, conclusion] = records;
const passed = (checks: Check[]) =>
  checks.length > 0 && checks.every((c) => c.state === "pass");
const custom = (comment: string) => ({
  title: "Homework",
  subject: "History",
  comment,
});

test("no empty or unchanged revision can pass", () => {
  for (const item of records)
    for (const draft of ["", "   ", "original", " original  "])
      assert.equal(passed(verify(item, "original", draft)), false);
});
test("grammar checks require real corrections and catch missing or deleted text", () => {
  const original = "My friends is reading books about plants.";
  const corrected = "My friends are reading books about plants.";
  const before = extraFindings(original);
  assert.equal(before[0].fix, "are");
  assert.equal(
    passed(verify(grammar, original, corrected, { before, after: [] })),
    true,
  );
  assert.equal(
    passed(
      verify(grammar, original, original + " More.", { before, after: before }),
    ),
    false,
  );
  assert.equal(
    passed(verify(grammar, original, "Books.", { before, after: [] })),
    false,
  );
  assert.equal(passed(verify(grammar, original, corrected)), false);
  assert.equal(
    passed(verify(grammar, original, corrected, { before: [], after: [] })),
    false,
  );
  assert.equal(writingScope("one\n\ntwo\n\nthree", grammar), "one\n\ntwo");
});
test("examples must be new, distinct, placed correctly and related to the passage", () => {
  const base = "Reading improves focus.\n\nReading builds vocabulary.";
  const one = " For example, daily reading introduces unfamiliar words.";
  const two =
    " For instance, reading stories helps students practice vocabulary.";
  for (const suffix of [
    one,
    one + one,
    " For example, yes. For example, no.",
    one + "\n\n" + two,
    " For example, cats have four legs. For instance, dogs like to bark.",
  ])
    assert.ok(!passed(verify(examples, base, base + suffix)));
  assert.ok(passed(verify(examples, base, base + one + two)));
  const single = custom("Add one example.");
  assert.match(taskFor(single).action, /1 supporting example/);
  assert.ok(passed(verify(single, base, base + one)));
});
test("working must include distinct steps and correct simple arithmetic", () => {
  const base = "Area = 24 m²";
  for (const revision of [
    "Area = 25 m²",
    "Area = length × width\n6 × 4 = 25",
    "Area = 6 × 4\nArea = 25 m²",
    "2 + 3\n= 6",
  ])
    assert.equal(passed(verify(calc, base, revision)), false);
  assert.ok(
    passed(
      verify(calc, base, "Area = length × width\nArea = 6 × 4\nArea = 24 m²"),
    ),
  );
});
test("citation pairs, heading styles and conclusion changes", () => {
  const base = "Caching speeds up searches. Indexes help.";
  const revised =
    "Caching speeds up searches [1]. Indexes help (Lee, 2020).\n\nReferences\n[1] Database Handbook";
  assert.ok(!passed(verify(refs, base, revised)));
  assert.ok(
    passed(verify(refs, base, revised + "\nLee (2020). Database systems.")),
  );
  assert.ok(
    passed(
      verify(
        formatting,
        "## One\nFirst.\nTWO\nNext.",
        "## One\nFirst.\n## Two\nNext.",
      ),
    ),
  );
  assert.ok(!passed(verify(conclusion, base, base + "\n\nThe end.")));
  assert.ok(
    passed(
      verify(
        conclusion,
        base,
        base +
          "\n\nCaching and indexes both help speed up searches, so both have a role in efficient databases.",
      ),
    ),
  );
});
test("specific constraints are combined and unknown requests need review", () => {
  const request = custom("Replace “red” with “blue” and use exactly 4 words.");
  assert.ok(passed(verify(request, "The sky is red.", "The sky is blue.")));
  assert.ok(
    !passed(verify(request, "The sky is red.", "The sky is now blue.")),
  );
  assert.ok(!passed(verify(request, "The sky is red.", "The sky is green.")));
  assert.equal(
    verify(custom("Revisit the tone."), "I hate it.", "I dislike it.").at(-1)
      ?.state,
    "review",
  );
});
test("drafts are optional and malformed revisions are rejected", () => {
  const data = demoData();
  const saved = {
    ...data,
    records: [
      { ...grammar, assignment: { original: "Before", revision: "After" } },
    ],
  };
  assert.ok(isStudentData(data));
  assert.ok(isStudentData(saved));
  assert.ok(
    !isStudentData({
      ...data,
      records: [
        { ...grammar, assignment: { original: "Before", revision: 2 } },
      ],
    }),
  );
});
