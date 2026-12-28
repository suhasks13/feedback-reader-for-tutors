import {
  criteriaFor,
  requestedCount,
  taskFor,
  type Feedback,
} from "./feedback";

export type Finding = {
  issue: string;
  detail: string;
  offset: number;
  fix?: string;
};
export type GrammarReport = { before: Finding[]; after: Finding[] };
export type Check = {
  label: string;
  detail: string;
  state: "pass" | "todo" | "review";
};
type Task = Pick<Feedback, "title" | "subject" | "comment">;
export const words = (s: string): string[] =>
  s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) ?? [];
const paragraphs = (s: string) =>
  s
    .trim()
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean);
const lines = (s: string) =>
  s
    .split(/\n/)
    .map((t) => t.trim())
    .filter(Boolean);
const clean = (t: string) => words(t).join(" ");
const unique = (a: string[]) => [...new Set(a.map(clean).filter(Boolean))];
function overlap(base: string, revision: string) {
  const tokens = words(base);
  const available = new Map<string, number>();
  for (const token of words(revision))
    available.set(token, (available.get(token) ?? 0) + 1);
  let same = 0;
  for (const token of tokens) {
    const count = available.get(token) ?? 0;
    if (count > 0) {
      same++;
      available.set(token, count - 1);
    }
  }
  return same / Math.max(1, tokens.length);
}
function concepts(text: string) {
  const ignore = new Set(
    "that this with have from they there their which would because also these some into about than when both only will them then more still very example".split(
      " ",
    ),
  );
  return new Set(
    words(text)
      .filter((w) => w.length >= 4 && !ignore.has(w))
      .map((w) => w.replace(/s$/, "")),
  );
}
function commonTopics(a: string, b: string) {
  const pool = concepts(b);
  return [...concepts(a)].filter((w) => pool.has(w)).length;
}
function check(
  label: string,
  pass: boolean,
  success: string,
  prompt: string,
): Check {
  return {
    label,
    state: pass ? "pass" : "todo",
    detail: pass ? success : prompt,
  };
}
function review(label: string, detail: string): Check {
  return { label, detail, state: "review" };
}

export function writingScope(t: string, item: Task) {
  const explicit = /first (?:two|2) paragraphs/i.test(item.comment);
  const initial =
    item.title === "Improve grammar" &&
    item.comment.includes("Your essay contains several grammatical mistakes");
  if (!explicit && !initial) return t;
  const breaks = [...t.matchAll(/\n[ \t]*\n(?:[ \t]*\n)*/g)];
  return t.slice(0, breaks[1]?.index ?? t.length);
}

// Additional high-confidence patterns for omissions in the English dictionary.
export function extraFindings(text: string): Finding[] {
  const findings: Finding[] = [];
  for (const m of text.matchAll(
    /\b(students|children|people|teachers|friends|books|parents|dogs|cats|workers|animals|results|examples|schools)\s+(is|was|has|does)\b|\b(he|she|it|the student|the teacher|the library|the book|the dog|the cat)\s+(are|were|have|do)\b/gi,
  )) {
    const issue = m[2] ?? m[4];
    if (/\b(if|wish|suppose)\s*$/i.test(text.slice(0, m.index))) continue;
    const fixes: Record<string, string> = {
      is: "are",
      was: "were",
      has: "have",
      does: "do",
      are: "is",
      were: "was",
      have: "has",
      do: "does",
    };
    findings.push({
      issue,
      offset: Array.from(text.slice(0, m.index + m[0].length - issue.length))
        .length,
      fix: fixes[issue.toLowerCase()],
      detail: "Match the verb to its subject.",
    });
  }
  return findings;
}
function exampleDetails(s: string) {
  const matches = [
    ...s.matchAll(
      /\b(?:for (?:example|instance)|another example(?: is)?|as an example|such as|to illustrate|one example(?: is)?|a case in point|example\s*\d*\s*:|e\.g\.)|^\s*(?:[-*]|\d+[.)])\s+/gim,
    ),
  ];
  return unique(
    matches
      .map(
        (m, i) =>
          s
            .slice(m.index + m[0].length, matches[i + 1]?.index)
            .split(/[.!?;\n]/)[0],
      )
      .filter((t) => words(t).length >= 4),
  );
}
function citationPairs(t: string) {
  const sections = t.split(
    /^\s*#*\s*(?:references?|works cited|bibliography|sources)\s*:?\s*$/im,
  );
  const entries = lines(sections.slice(1).join("\n"));
  const valid = entries.filter((s) => words(s).length >= 3);
  const cites = new Set<string>();
  for (const m of sections[0].matchAll(/\[(\d+)\]/g)) {
    if (
      valid.some(
        (e) => e.startsWith("[" + m[1] + "]") || e.startsWith(m[1] + "."),
      )
    )
      cites.add(m[1]);
  }
  for (const m of sections[0].matchAll(
    /\b([\p{L}'’-]+)(?: et al\.)?(?:,\s*|\s+\(?)(\d{4})\b/gu,
  )) {
    if (
      valid.some(
        (e) => words(e).includes(m[1].toLowerCase()) && e.includes(m[2]),
      )
    )
      cites.add(m[1].toLowerCase() + m[2]);
  }
  return cites;
}
function working(t: string) {
  const rows = lines(t).filter((s) =>
    /[\dA-Za-z)]\s*[:=→]\s*[-+\dA-Za-z(]|\d\s*[+*/×x÷−-]\s*\d|^=\s*[-\d]/.test(
      s,
    ),
  );
  let incorrect = "";
  // Check single numeric operations with an answer on the same or following line.
  // Pasted formulas are always data, never executed.
  const answer = /=\s*(-?\d+(?:\.\d+)?)(?:\s*[a-z²³]+)?[.]?$/i;
  for (const [i, s] of rows.entries()) {
    const m = s.match(
      /^(?:([^=]+)\s*[:=])?\s*(-?\d+(?:\.\d+)?)\s*([+*x×/÷−-])\s*(-?\d+(?:\.\d+)?)(?:\s*=\s*(-?\d+(?:\.\d+)?)(?:\s*[a-z²³]+)?)?\.?$/i,
    );
    if (!m) continue;
    const next = rows[i + 1] ?? "";
    const nextLabel = next.split("=")[0].trim();
    const sameExpression =
      !nextLabel ||
      nextLabel === (m[1] ?? "").trim() ||
      /^(?:result|answer|total)$/i.test(nextLabel);
    const value =
      m[5] ?? (sameExpression ? next.match(answer)?.[1] : undefined);
    if (value === undefined) continue;
    const a = Number(m[2]),
      b = Number(m[4]);
    const result =
      m[3] === "+"
        ? a + b
        : /[-−]/.test(m[3])
          ? a - b
          : /[÷/]/.test(m[3])
            ? a / b
            : a * b;
    if (
      !Number.isFinite(result) ||
      Math.abs(result - Number(value)) > 0.000001
    ) {
      incorrect = s + (m[5] ? "" : " → " + next);
      break;
    }
  }
  return {
    count: new Set(rows).size,
    incorrect,
    hasOperation: rows.some((s) => /\d\s*[+*/×x÷−-]\s*\d/.test(s)),
    hasAnswer: rows.some((s) => answer.test(s)),
  };
}
function repeated(s: string) {
  const list = words(s);
  const chunks = list.slice(2).map((_, i) => list.slice(i, i + 3).join(" "));
  return chunks.length - new Set(chunks).size;
}

export function verify(
  item: Task,
  original: string,
  revised: string,
  grammar?: GrammarReport,
): Check[] {
  if (!original.trim() || !revised.trim())
    return [
      check(
        "Keep the assignment",
        false,
        "",
        "Add both the original and your revision.",
      ),
    ];
  const changed = original.trim() !== revised.trim();
  const result: Check[] = [];
  const text = revised.trim();
  const body = paragraphs(text);
  const before = paragraphs(original);
  const old = original.trim();
  const rows = lines(text);
  const criteria = criteriaFor(item);
  const requirements = item.comment;
  const meaningful = clean(text) !== clean(old);

  const wordLimit = requirements.match(
    /\b(at least|at most|no more than|under|fewer than|over|exactly|minimum of|maximum of|limit (?:of|to))\s+(\d[\d,]*)\s+words?/i,
  );
  if (wordLimit) {
    const amount = Number(wordLimit[2].replaceAll(",", ""));
    const length = words(text).length;
    const ok = /exactly/i.test(wordLimit[1])
      ? length === amount
      : /at least|minimum/i.test(wordLimit[1])
        ? length >= amount
        : /under|fewer/i.test(wordLimit[1])
          ? length < amount
          : /over/i.test(wordLimit[1])
            ? length > amount
            : length <= amount;
    result.push(
      check(
        "Word count",
        ok,
        "The revision meets the target at " + length + " words.",
        length + " words so far. Aim for " + wordLimit[0] + ".",
      ),
    );
  }
  const replacement = requirements.match(
    /(?:replace|change)\s+["“‘']([^"”’']+)["”’']\s+(?:with|to)\s+["“‘']([^"”’']+)["”’']/i,
  );
  if (replacement) {
    const [, removed, added] = replacement;
    const ok =
      old.includes(removed) && !text.includes(removed) && text.includes(added);
    result.push(
      check(
        "Requested wording",
        ok,
        "Replaced “" + removed + "” with “" + added + "”.",
        "Change “" + removed + "” to “" + added + "”.",
      ),
    );
  }
  if (
    changed &&
    words(old).length >= 5 &&
    overlap(old, text) < 0.32 &&
    !criteria.includes("calculation") &&
    !wordLimit
  ) {
    result.push(
      review(
        "Large rewrite",
        "Very little of the original remains. Compare the drafts to make sure you kept the intended meaning.",
      ),
    );
  }
  for (const kind of criteria) {
    switch (kind) {
      case "grammar": {
        if (!grammar) {
          result.push(
            review(
              "English grammar",
              "The full English checker is unavailable. Review your spelling, punctuation and sentence structure.",
            ),
          );
          break;
        }
        const count = grammar.before.length,
          remaining = grammar.after.length;
        if (remaining) {
          result.push(
            check(
              "English grammar",
              false,
              "",
              remaining +
                " possible issue" +
                (remaining === 1 ? "" : "s") +
                " remaining. The original had " +
                count +
                ".",
            ),
          );
        } else if (
          !count &&
          criteria.length > 1 &&
          /\b(?:keep|maintain|preserve)\b[^.!?\n]{0,40}\b(?:punctuation|spelling|grammar)\b/i.test(
            requirements,
          )
        ) {
          result.push(
            check(
              "English grammar",
              true,
              "No new spelling or grammar issues detected.",
              "",
            ),
          );
        } else if (!count) {
          result.push(
            review(
              "English grammar",
              "No specific error was detected in the original. Compare your edits with your tutor’s wording.",
            ),
          );
        } else if (
          overlap(writingScope(original, item), writingScope(revised, item)) <
            0.4 ||
          words(writingScope(revised, item)).length <
            words(writingScope(original, item)).length * 0.7
        ) {
          result.push(
            review(
              "Check for deleted text",
              "The flagged errors are gone, but much of the passage was removed. Confirm the corrected sentences are still present.",
            ),
          );
        } else
          result.push(
            check(
              "English grammar",
              true,
              count +
                " flagged issue" +
                (count === 1 ? "" : "s") +
                " resolved. No remaining issues detected.",
              "",
            ),
          );
        break;
      }
      case "examples": {
        const target = requestedCount(item, "examples");
        const existing = new Set(exampleDetails(old));
        const added = exampleDetails(text).filter((e) => !existing.has(e));
        const n = added.length;
        const inSecond =
          /paragraph (?:two|2)|second paragraph/i.test(requirements) ||
          taskFor(item).action.endsWith("to paragraph two");
        result.push(
          check(
            "Supporting examples",
            n >= target,
            n +
              " distinct example" +
              (n === 1 ? "" : "s") +
              " added. Check that each supports your claim.",
            n +
              " of " +
              target +
              " detected. Introduce specific cases with “For example,” or “For instance,” and describe each in a full sentence.",
          ),
        );
        if (inSecond && n >= target)
          result.push(
            check(
              "Placement",
              exampleDetails(body[1] ?? "").filter((e) => added.includes(e))
                .length >= target,
              "Your examples are in paragraph two.",
              "Place the requested examples in the second paragraph. Separate paragraphs with a blank line.",
            ),
          );
        if (
          n >= target &&
          concepts(old).size >= 2 &&
          !commonTopics(old, added.join(" "))
        )
          result.push(
            review(
              "Relevance",
              "The examples share no topic words with the original. Check that they support your claim.",
            ),
          );
        break;
      }
      case "calculation": {
        const steps = working(text),
          prior = working(old);
        const valid =
          steps.count >= 2 &&
          steps.hasOperation &&
          steps.hasAnswer &&
          (steps.count > prior.count ||
            (!!prior.incorrect && !steps.incorrect));
        result.push(
          check(
            "Calculation steps",
            valid,
            steps.count +
              " lines of working detected, including an operation and result.",
            "Show the formula, substituted numbers and result on separate lines. Include an operation such as 6 × 4 = 24.",
          ),
        );
        if (steps.incorrect)
          result.push(
            check(
              "Arithmetic",
              false,
              "",
              "Recheck the result of " + steps.incorrect,
            ),
          );
        break;
      }
      case "references": {
        const needed = requestedCount(item, "references");
        const baseline = citationPairs(old);
        const paired = [...citationPairs(text)].filter(
          (c) => !baseline.has(c),
        ).length;
        result.push(
          check(
            "Citations and references",
            paired >= needed,
            paired +
              (paired === 1
                ? " new citation has a matching entry."
                : " new citations have matching entries.") +
              " Confirm the sources are accurate.",
            paired +
              " of " +
              needed +
              " pairs found. Cite a claim with [1] or (Patel, 2024), then add the matching entry under a References heading.",
          ),
        );
        break;
      }
      case "conclusion": {
        const last = body.at(-1) ?? "";
        const topics = commonTopics(body.slice(0, -1).join(" ") || old, last);
        result.push(
          check(
            "Revised conclusion",
            clean(last) !== clean(before.at(-1) ?? "") &&
              words(last).length >= 10 &&
              topics >= 2,
            "The final paragraph now revisits " +
              topics +
              " topic words. Confirm it summarizes the central arguments.",
            "Rewrite the last paragraph in full sentences. Refer back to two key ideas from the body.",
          ),
        );
        break;
      }
      case "formatting": {
        const heads = rows.filter((r) =>
          /^#{1,6}\s|^\d+\.\s|^[A-Z][A-Z ]+$|^[A-Z][^.!?]{0,48}:$/.test(r),
        );
        const markers = new Set(
          heads.map(
            (h) =>
              h.match(/^#+/)?.[0] ??
              (/^\d/.test(h) ? "number" : h.endsWith(":") ? "colon" : "upper"),
          ),
        );
        const ok =
          heads.length >= 2 &&
          markers.size === 1 &&
          !/\S {2,}\S|\n{3}|[ \t]+\n/.test(text);
        result.push(
          check(
            "Consistent headings and spacing",
            ok && changed,
            heads.length + " matching text headings with consistent spacing.",
            "Use a consistent style for at least two headings, such as ## Introduction and ## Results. Remove extra spaces and blank lines.",
          ),
        );
        break;
      }
      case "axes": {
        const labels = rows.filter(
          (s) =>
            /^[xy](?:[- ]axis)?\s*[:=]/i.test(s) && /\(.+\)|\[.+\]/.test(s),
        );
        result.push(
          check(
            "Axis labels and units",
            changed &&
              new Set(labels.map((s) => s[0].toLowerCase())).size === 2,
            "Both text labels include units.",
            "Write labels like X: Time (s) and Y: Distance (m) on separate lines.",
          ),
        );
        break;
      }
      case "hypothesis":
        result.push(
          check(
            "Testable prediction",
            meaningful &&
              /\bif\b.{4,}\bthen\b.{4,}/i.test(text) &&
              /\bbecause\b/i.test(text),
            "The draft has an if–then prediction and a reason.",
            "Write “If …, then … because …” with the variables you can measure.",
          ),
        );
        break;
      case "tests": {
        const tests = rows.filter(
          (r) =>
            /assert|expect|=>|→|should (?:return|equal)/i.test(r) &&
            !old.includes(r),
        );
        result.push(
          check(
            "Boundary tests",
            new Set(tests).size >= 2,
            "Two new test cases detected. Run them to confirm the results.",
            "Show two different input and expected output pairs using → or assertions.",
          ),
        );
        break;
      }
      case "transition":
        result.push(
          check(
            "Paragraph transition",
            !!body[1] &&
              body[1] !== before[1] &&
              /^(however|furthermore|similarly|in addition|also|moreover|consequently|for this reason|by contrast|in contrast|on the other hand|therefore|as a result)\b/i.test(
                body[1],
              ),
            "The second paragraph now starts with a transition.",
            "Begin the second paragraph with a transition that shows how the ideas connect.",
          ),
        );
        break;
      case "concise":
        result.push(
          check(
            "Reduce repetition",
            words(text).length < words(old).length &&
              repeated(text) < repeated(old),
            "The new version is shorter and repeats fewer phrases.",
            "Remove repeated phrases and keep the main idea intact.",
          ),
        );
        break;
      case "definitions":
        result.push(
          check(
            "Define two terms",
            unique(
              text
                .split(/[.?!\n]/)
                .filter(
                  (s) =>
                    /\b(?:means|refers to|is defined as|describes)\b/i.test(
                      s,
                    ) && !old.includes(s.trim()),
                ),
            ).length >= 2,
            "Two definition sentences added.",
            "Define each term with “means” or “refers to” in a separate sentence.",
          ),
        );
        break;
      case "code":
        result.push(
          check(
            "Explain your code",
            rows.some(
              (r) =>
                /^(?:\/\/|#|\/\*)/.test(r) &&
                words(r).length >= 5 &&
                !old.includes(r),
            ),
            "A descriptive comment was added. Confirm it matches the code.",
            "Add a comment naming the inputs and return value of your function.",
          ),
        );
        break;
      case "diagram":
        result.push(
          review(
            "Diagram review",
            "Check the labels on the actual image. The editor can only inspect pasted text.",
          ),
        );
        break;
      case "thesis":
      case "analysis": {
        const segment = kind === "thesis" ? body[0] : text;
        const target = kind === "thesis" ? before[0] : old;
        const ok =
          clean(segment) !== clean(target) &&
          segment
            .split(/[.!?]/)
            .some(
              (s) =>
                /\b(because|suggests that|shows that|demonstrates|indicates|therefore|argue that|since|as a result)\b/i.test(
                  s,
                ) &&
                words(s).length >= 8 &&
                !target.includes(s.trim()),
            );
        result.push(
          check(
            kind === "thesis" ? "Introduction and thesis" : "Reasoning",
            ok,
            "A new sentence connects a claim to a reason. Confirm it reflects your argument.",
            "Add a full sentence linking your claim and reason, using a phrase such as “because” or “this shows that”.",
          ),
        );
        break;
      }
    }
  }
  if (!criteria.length && !wordLimit && !replacement)
    result.push(
      review(
        "Tutor review needed",
        "This request needs human judgment. Compare your changes with the original comment before completing the task.",
      ),
    );
  if (!changed && result.every((c) => c.state !== "todo"))
    result.unshift(
      check(
        "Make a revision",
        false,
        "",
        "Edit the draft to address your tutor’s comment.",
      ),
    );
  return result;
}
