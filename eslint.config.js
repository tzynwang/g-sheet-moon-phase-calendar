import stylistic from "@stylistic/eslint-plugin";
import jsdoc from "eslint-plugin-jsdoc";

/**
 * Report a `//` comment of one sentence that ends with a full stop. `//` comments on consecutive
 * lines of their own are read as one comment, and a comment of several sentences keeps its full
 * stop.
 */
const lineCommentFullStop = {
  meta: { type: "layout", fixable: "code" },
  create(context) {
    const sourceCode = context.sourceCode;

    function isOwnLine(comment) {
      const line = sourceCode.lines[comment.loc.start.line - 1];
      return line.slice(0, comment.loc.start.column).trim() === "";
    }

    function continues(previous, comment) {
      return (
        isOwnLine(previous) &&
        isOwnLine(comment) &&
        comment.loc.start.line === previous.loc.end.line + 1
      );
    }

    return {
      Program() {
        const lineComments = sourceCode
          .getAllComments()
          .filter((c) => c.type === "Line");
        const groups = [];
        for (const comment of lineComments) {
          const group = groups.at(-1);
          if (group && continues(group.at(-1), comment)) group.push(comment);
          else groups.push([comment]);
        }

        for (const group of groups) {
          const text = group.map((c) => c.value.trim()).join(" ");
          const isOneSentence = !/\.\s+[A-Z]/.test(text);
          if (!text.endsWith(".") || text.endsWith("..") || !isOneSentence)
            continue;

          const last = group.at(-1);
          const fullStop =
            last.range[0] + "//".length + last.value.trimEnd().length - 1;
          context.report({
            loc: last.loc,
            message: "One-sentence `//` comments don't end with a full stop.",
            fix: (fixer) => fixer.removeRange([fullStop, fullStop + 1]),
          });
        }
      },
    };
  },
};

/**
 * The comment format rules from .claude/rules/comments.md that a linter can check. JSDoc layout,
 * wrapping and full stops are left to prettier-plugin-jsdoc.
 */
export default [
  { ignores: ["dist/"] },
  {
    files: ["**/*.js"],
    plugins: {
      "@stylistic": stylistic,
      jsdoc,
      local: { rules: { "line-comment-full-stop": lineCommentFullStop } },
    },
    rules: {
      "local/line-comment-full-stop": "error",
      "capitalized-comments": [
        "error",
        "always",
        { ignoreConsecutiveComments: true },
      ],
      // Non-JSDoc comments are `//` lines, never `/* */` blocks
      "@stylistic/multiline-comment-style": ["error", "separate-lines"],
      "jsdoc/no-bad-blocks": "error",
      "@stylistic/max-len": [
        "error",
        {
          code: 100,
          ignoreUrls: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
        },
      ],
    },
  },
];
