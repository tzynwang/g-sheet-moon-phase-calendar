import stylistic from "@stylistic/eslint-plugin";
import jsdoc from "eslint-plugin-jsdoc";

/**
 * The comment format rules from .claude/rules/comments.md that a linter can check. JSDoc layout,
 * wrapping and full stops are left to prettier-plugin-jsdoc.
 */
export default [
  { ignores: ["dist/"] },
  {
    files: ["**/*.js"],
    plugins: { "@stylistic": stylistic, jsdoc },
    rules: {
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
