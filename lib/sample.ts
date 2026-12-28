import {
  localDay,
  type Feedback,
  type StudentData,
  type Source,
  type Priority,
} from "./feedback";

type Seed = [
  string,
  string,
  Source,
  Priority,
  string,
  number,
  "Pending" | "In Progress" | number,
];

const samples: Seed[] = [
  [
    "Add supporting examples",
    "English",
    "Tutor Notes",
    "Medium",
    "Your arguments need more relevant examples to support your explanation.",
    0,
    "Pending",
  ],
  [
    "Explain calculations",
    "Mathematics",
    "Rubric",
    "High",
    "Show all calculation steps instead of writing only the final answer.",
    1,
    "In Progress",
  ],
  [
    "Add references",
    "Computer Science",
    "Revision",
    "Medium",
    "Include references for the information used in your assignment.",
    2,
    1,
  ],
  [
    "Improve grammar",
    "English",
    "Rubric",
    "High",
    "Your essay contains several grammatical mistakes. Review sentence structure.",
    3,
    "Pending",
  ],
  [
    "Improve formatting",
    "Computer Science",
    "Tutor Notes",
    "Low",
    "Maintain consistent headings, spacing and formatting.",
    4,
    "Pending",
  ],
  [
    "Improve conclusion",
    "English",
    "Revision",
    "Medium",
    "Your conclusion should summarize the main arguments more effectively.",
    5,
    "Pending",
  ],
  [
    "Label graph axes",
    "Mathematics",
    "Rubric",
    "Medium",
    "Make sure both axes include the variable name and unit of measurement.",
    6,
    3,
  ],
  [
    "Clarify your hypothesis",
    "Physics",
    "Class Notes",
    "Medium",
    "Make a measurable prediction about how the pendulum’s length affects its period.",
    7,
    4,
  ],
  [
    "Cover edge cases",
    "Computer Science",
    "Tutor Notes",
    "Medium",
    "Try test cases at both ends of the allowed input range.",
    9,
    6,
  ],
  [
    "Strengthen your thesis",
    "English",
    "Revision",
    "Medium",
    "Your introduction sets the scene but should also state the central argument.",
    11,
    7,
  ],
  [
    "Label the circuit diagram",
    "Physics",
    "Rubric",
    "Low",
    "Identify each component on the circuit diagram so a classmate can rebuild it.",
    14,
    10,
  ],
  [
    "Link your ideas",
    "English",
    "Tutor Notes",
    "Low",
    "Use a transition to connect the second paragraph to your opening point.",
    17,
    14,
  ],
];

export function demoData(now = new Date()): StudentData {
  const ago = (days: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    return date;
  };
  const records = samples.map(
    (
      [title, subject, source, priority, comment, days, state],
      i,
    ): Feedback => ({
      id: "sample-" + i,
      title,
      subject,
      source,
      priority,
      comment,
      date: localDay(ago(days)),
      status: typeof state === "number" ? "Completed" : state,
      completedAt:
        typeof state === "number" ? ago(state).toISOString() : undefined,
    }),
  );
  return { name: "Alex Morgan", records };
}
