import { LocalLinter } from "harper.js";
import { slimBinary } from "harper.js/slimBinary";
import type { Finding } from "./verify";

// Load the English checker on a separate thread. Only the bundled dictionary is fetched.
const engine = new LocalLinter({ binary: slimBinary });
async function scan(text: string) {
  const result: Finding[] = [];
  const lints = await engine.lint(text, { language: "plaintext" });
  for (const lint of lints) {
    const category = lint.lint_kind();
    const issue = lint.get_problem_text();
    if (
      [
        "Agreement",
        "Grammar",
        "Spelling",
        "Typo",
        "Capitalization",
        "Punctuation",
        "Repetition",
        "WordOrder",
        "BoundaryError",
        "WordChoice",
      ].includes(category) ||
      /indefinite article/i.test(lint.message())
    ) {
      const span = lint.span();
      const suggestions = lint.suggestions();
      const first = suggestions[0];
      const fix = first?.get_replacement_text();
      result.push({
        issue,
        offset: span.start,
        detail: lint.message().replaceAll("`", ""),
        fix: first?.kind() === 2 ? issue + fix : fix,
      });
      suggestions.forEach((s) => s.free());
      span.free();
    }
    lint.free();
  }
  return result;
}
let previous: string | undefined;
let source: Finding[] = [];
self.onmessage = async ({
  data,
}: {
  data: { original: string; revision: string; id: number };
}) => {
  try {
    if (previous !== data.original) {
      source = await scan(data.original);
      previous = data.original;
    }
    const before = source;
    const after =
      data.original === data.revision ? before : await scan(data.revision);
    self.postMessage({ id: data.id, before, after });
  } catch {
    self.postMessage({ id: data.id, failed: true });
  }
};
