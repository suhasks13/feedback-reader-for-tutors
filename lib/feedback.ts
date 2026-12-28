export const sources = [
  "Rubric",
  "Tutor Notes",
  "Revision",
  "Class Notes",
] as const;
export const priorities = ["High", "Medium", "Low"] as const;
export const statuses = ["Pending", "In Progress", "Completed"] as const;
export type Priority = (typeof priorities)[number];
export type Source = (typeof sources)[number];
export type Status = (typeof statuses)[number];
export interface Assignment {
  original: string;
  revision?: string;
  completion?: "checks" | "self";
}
export interface Feedback {
  id: string;
  title: string;
  comment: string;
  subject: string;
  source: Source;
  priority: Priority;
  date: string;
  status: Status;
  completedAt?: string;
  assignment?: Assignment;
}
export type Draft = Omit<
  Feedback,
  "status" | "completedAt" | "id" | "assignment"
>;
export type StudentData = {
  name: string;
  records: Feedback[];
  lastSeen?: string;
};

export function localDay(date = new Date()) {
  return [
    date.getFullYear().toString().padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function validDay(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= "0001-01-01" &&
    localDay(new Date(value + "T12:00")) === value
  );
}

export function formatDay(day: string) {
  return new Date(day + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function isStudentData(data: unknown): data is StudentData {
  if (!data || typeof data !== "object") return false;
  const { name, records, lastSeen } = data as StudentData;
  return (
    typeof name === "string" &&
    !!name.trim() &&
    (!lastSeen || typeof lastSeen === "string") &&
    Array.isArray(records) &&
    records.every(
      (r) =>
        r &&
        [r.id, r.title, r.subject, r.comment].every(
          (s) => typeof s === "string" && !!s.trim(),
        ) &&
        sources.includes(r.source) &&
        priorities.includes(r.priority) &&
        statuses.includes(r.status) &&
        validDay(r.date) &&
        (r.assignment === undefined ||
          (r.assignment &&
            typeof r.assignment.original === "string" &&
            (r.assignment.revision === undefined ||
              typeof r.assignment.revision === "string"))) &&
        (r.status !== "Completed" ||
          (!!r.completedAt && Number.isFinite(Date.parse(r.completedAt)))),
    ) &&
    new Set(records.map((r) => r.id)).size === records.length
  );
}

export function statistics(items: Feedback[]) {
  const total = items.length;
  const done = items.filter((r) => r.status === "Completed").length;
  const high = items.filter(
    (r) => r.priority === "High" && r.status !== "Completed",
  ).length;
  return {
    total,
    done,
    high,
    open: total - done,
    percent: total ? Math.round((100 * done) / total) : 0,
  };
}

export function orderedTasks(records: Feedback[]) {
  // New entries are prepended. Reverse first to preserve oldest entry on same-day ties.
  return [...records]
    .reverse()
    .sort(
      (a, b) =>
        Number(a.status === "Completed") - Number(b.status === "Completed") ||
        priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
        a.date.localeCompare(b.date),
    );
}

export function recommended(records: Feedback[]) {
  return orderedTasks(records).find((r) => r.status !== "Completed");
}

export function withStatus(record: Feedback, status: Status): Feedback {
  return {
    ...record,
    status,
    completedAt: status === "Completed" ? new Date().toISOString() : undefined,
  };
}

export function matches(r: Feedback, query: string) {
  return [r.title, r.subject, r.source, r.comment, r.priority, r.status]
    .join(" ")
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}

export function getSubjects(records: Feedback[]) {
  return Array.from(new Set(records.map((item) => item.subject)));
}

export type Criterion =
  | "grammar"
  | "examples"
  | "calculation"
  | "conclusion"
  | "references"
  | "formatting"
  | "axes"
  | "tests"
  | "code"
  | "hypothesis"
  | "thesis"
  | "transition"
  | "definitions"
  | "diagram"
  | "concise"
  | "analysis";
type Rule = [RegExp, string, string, string, Criterion];
const rules: Rule[] = [
  [
    /grammar|grammatical|sentence structure|punctuation|spelling|typo|subject.verb agreement|verb tense|capitaliz|capitalis/i,
    "Fix grammar in the first two paragraphs",
    "Small errors can make readers pause or misread a sentence. Check that each sentence expresses a complete thought.",
    "Read the first two paragraphs aloud. Correct spelling, verb agreement and punctuation, then read them once more to check the flow.",
    "grammar",
  ],
  [
    /example|supporting evidence|support your (claim|argument)/i,
    "Add two relevant examples to paragraph two",
    "Your reader needs evidence that connects the claim to a real situation.",
    "Choose two details from your reading. After each example, add one sentence explaining how it supports your point.",
    "examples",
  ],
  [
    /calculat|show.*(work|step)|equation|formula|working out/i,
    "Show every step in your first calculation",
    "A final answer alone makes it difficult to follow your reasoning or identify where a mistake happened.",
    "Write the formula, substitute your values and show each operation on a separate line. Check your units and compare the result with your original answer.",
    "calculation",
  ],
  [
    /conclu|summari[zs]e/i,
    "Rewrite the conclusion around two key points",
    "The last paragraph should bring your argument together and remind the reader why it matters.",
    "Restate your main idea in fresh words, connect two supporting points and finish with one sentence about their significance.",
    "conclusion",
  ],
  [
    /referenc|cit(e|ation)|bibliograph|source(s)? for/i,
    "Add citations for two unsupported claims",
    "Readers need to know where the evidence came from so they can verify it.",
    "Find two claims based on outside information. Add an in-text citation to each and a matching entry in your reference list.",
    "references",
  ],
  [
    /\bformat|heading|spacing|layout/i,
    "Standardize headings and spacing on the first page",
    "Inconsistent formatting makes sections harder to scan and their hierarchy less clear.",
    "Choose one style for headings and one for body text. Apply both on page one, then check the space between sections.",
    "formatting",
  ],
  [
    /\b(axis|axes|charts?|graphs?)\b|label.*unit/i,
    "Label both axes on your first graph",
    "The reader needs to know what each axis measures and how to interpret the scale.",
    "Name each variable, add its unit in parentheses and check the tick intervals against the data.",
    "axes",
  ],
  [
    /test case|edge case|unit test|boundary/i,
    "Write two tests for boundary values",
    "A normal input only checks the most common path through your solution.",
    "Pick the smallest and largest valid inputs. Record the expected output for both, run the tests and compare the results.",
    "tests",
  ],
  [
    /code|function|variable|algorithm/i,
    "Clarify the purpose of your first function",
    "A reader should be able to follow what your solution does without tracing each instruction.",
    "Give the function a descriptive name. Add a short comment describing its inputs, outcome and one important assumption.",
    "code",
  ],
  [
    /hypothesis|experiment|control group/i,
    "State one testable prediction before the method",
    "An experiment needs a specific prediction that you can check against your measurements.",
    "Write an if–then statement naming the variable you will change and the outcome you will measure. Add one reason for your prediction.",
    "hypothesis",
  ],
  [
    /introduct|thesis|opening/i,
    "End your introduction with a one-sentence thesis",
    "The reader needs a clear statement of your position before seeing the evidence.",
    "Identify your central claim and the two reasons behind it. Combine them into a sentence at the end of the opening paragraph.",
    "thesis",
  ],
  [
    /transition|flow|cohesi|connect.*paragraph/i,
    "Connect the first two paragraphs with a transition",
    "Readers need to understand the link between consecutive ideas.",
    "Decide whether the second paragraph adds to or contrasts with the first. Rewrite its opening sentence to make that relationship explicit.",
    "transition",
  ],
  [
    /\bdefin(e|ition)|terminology|technical term/i,
    "Define the first two technical terms you use",
    "A reader unfamiliar with the subject needs context for specialist language.",
    "Find the first two specialist terms and give each a short plain-language definition where it first appears.",
    "definitions",
  ],
  [
    /diagram|illustrati/i,
    "Label the main parts of your first diagram",
    "The diagram should make sense even before a reader looks at the surrounding paragraph.",
    "Add labels and a one-sentence caption. Check that the names match the terms used in your explanation.",
    "diagram",
  ],
  [
    /concise|wordy|repeti|shorten/i,
    "Cut two repeated phrases from the opening section",
    "Repeated wording can distract from the main idea.",
    "Underline repeated points, keep the clearest version of each and check that the paragraph still makes sense.",
    "concise",
  ],
  [
    /analysis|analy[sz]e|depth|explain/i,
    "Explain the reasoning behind your first claim",
    "Your reader needs to see why your evidence leads to the point you are making.",
    "Follow your first claim with one sentence explaining why it is true and one sentence connecting it to the assignment question.",
    "analysis",
  ],
];

type Prompt = Pick<Feedback, "title" | "comment" | "subject">;
function selectRule(item: Prompt) {
  // Prefer the first specific issue mentioned, even when a later line has another keyword.
  // Keep the generic explanation rule as a fallback for ambiguous comments.
  const firstMatch = (text: string) => {
    let selected: Rule | undefined;
    let position = Infinity;
    for (const entry of rules) {
      const index = text.search(entry[0]);
      if (index < 0) continue;
      if (entry === rules.at(-1) && selected) continue;
      if (index < position) {
        selected = entry;
        position = index;
      }
    }
    return selected;
  };
  return firstMatch(item.comment) ?? firstMatch(item.title);
}

export function criteriaFor(item: Prompt) {
  const primary = selectRule(item);
  const kinds = new Set<Criterion>();
  if (primary) kinds.add(primary[4]);
  // Capture explicit additional requests without treating incidental words as requirements.
  for (const [trigger, kind] of [
    [/\b(?:grammar|spelling|punctuation|grammatical|typos?)\b/i, "grammar"],
    [/\b(?:examples?|supporting evidence)\b/i, "examples"],
    [/\b(?:references?|citations?|bibliography)\b/i, "references"],
    [/\b(?:conclusion|closing paragraph)\b/i, "conclusion"],
    [/\b(?:calculations?|working out)\b/i, "calculation"],
    [/\b(?:formatting|headings|spacing)\b/i, "formatting"],
  ] as const)
    if (trigger.test(item.comment)) kinds.add(kind);
  return [...kinds];
}

export function requestedCount(item: Prompt, kind: "examples" | "references") {
  const pattern =
    kind === "examples"
      ? /\b(an?|one|two|three|four|five|[1-9]\d?)\s+(?:(?:more|new|relevant|supporting|specific|concrete|additional)\s+)*examples?\b/i
      : /\b(an?|one|two|three|four|five|[1-9]\d?)\s+(?:(?:more|new|academic|relevant|credible|additional|in-text)\s+)*(?:references?|citations?|sources?)\b/i;
  const amount = (item.comment.match(pattern) ??
    item.title.match(pattern))?.[1].toLowerCase();
  if (!amount) return 2;
  const numbers: Record<string, number> = {
    a: 1,
    an: 1,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
  };
  return numbers[amount] ?? Number(amount);
}

export function taskFor(item: Prompt) {
  const rule = selectRule(item);
  if (rule && (rule[4] === "examples" || rule[4] === "references")) {
    const amount = requestedCount(item, rule[4]);
    if (amount !== 2)
      return {
        action:
          rule[4] === "examples"
            ? "Add " +
              amount +
              " supporting example" +
              (amount === 1 ? "" : "s") +
              " to your argument"
            : "Add " +
              amount +
              " citation" +
              (amount === 1 ? "" : "s") +
              " with matching references",
        explanation: rule[2],
        suggestion:
          rule[4] === "examples"
            ? "Describe a concrete case for each example and explain how it supports your claim."
            : "Place each citation next to its claim and add a matching entry to your reference list.",
      };
  }
  if (rule)
    return { action: rule[1], explanation: rule[2], suggestion: rule[3] };
  return {
    action: "Revise one section for “" + item.title + "”",
    explanation:
      "Use the comment as a check for your " +
      item.subject +
      " assignment. Identify one passage or step where your work differs from the tutor’s expectation.",
    suggestion:
      "Highlight that passage or step, revise it and write a sentence explaining how your change addresses the comment. Compare both versions before marking the task complete.",
  };
}
