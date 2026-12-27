import stylelint from "stylelint";

const {
  createPlugin,
  utils: { report, ruleMessages },
} = stylelint;

/** Report a root rule that follows `@keyframes`, which belong at the end of the file. */
const keyframesLast = createPlugin(
  "local/keyframes-last",
  (enabled) => (root, result) => {
    if (!enabled) return;
    let seenKeyframes = false;
    for (const node of root.nodes) {
      if (node.type === "atrule" && node.name === "keyframes")
        seenKeyframes = true;
      else if (node.type === "rule" && seenKeyframes) {
        report({
          ruleName: "local/keyframes-last",
          result,
          node,
          message: "Move `@keyframes` below this rule, to the end of the file.",
        });
      }
    }
  },
);

/** Report a stylesheet that doesn't open with a comment (after any `@import`). */
const headerComment = createPlugin(
  "local/header-comment",
  (enabled) => (root, result) => {
    if (!enabled) return;
    const first = root.nodes.find(
      (node) => !(node.type === "atrule" && node.name === "import"),
    );
    if (first?.type === "comment") return;
    report({
      ruleName: "local/header-comment",
      result,
      node: first ?? root,
      message:
        "Open the file with a comment on what it styles and where its markup lives.",
    });
  },
);

/**
 * Report a class or declared custom property whose prefix differs from the file's first one,
 * e.g. ".cal-day" and "--cal-cell" share "cal".
 */
const filePrefix = createPlugin(
  "local/file-prefix",
  (enabled) => (root, result) => {
    if (!enabled) return;
    const messages = ruleMessages("local/file-prefix", {
      mismatch: (name, prefix) =>
        `"${name}" should use this file's prefix "${prefix}-".`,
    });
    let prefix;

    function check(name, node) {
      const own = name.replace(/^(\.|--)/, "").split("-")[0];
      prefix ??= own;
      if (own === prefix) return;
      report({
        ruleName: "local/file-prefix",
        result,
        node,
        word: name,
        message: messages.mismatch(name, prefix),
      });
    }

    root.walk((node) => {
      if (node.type === "rule") {
        for (const className of node.selector.match(/\.[a-z][\w-]*/gi) ?? [])
          check(className, node);
      } else if (node.type === "decl" && node.prop.startsWith("--")) {
        check(node.prop, node);
      }
    });
  },
);

/**
 * The CSS layout and comment rules a linter can check; .claude/rules/css.md and comments.md
 * cover the rest.
 */
export default {
  ignoreFiles: ["dist/**", "src/preflight.css"],
  plugins: [
    "stylelint-order",
    "@stylistic/stylelint-plugin",
    keyframesLast,
    headerComment,
    filePrefix,
  ],
  rules: {
    "local/keyframes-last": true,
    "local/header-comment": true,
    "local/file-prefix": true,
    // One rule per element; a grouped rule for shared styles counts as a different selector
    "no-duplicate-selectors": true,
    // Nest only the parent's states (`&[…]`, `&:…`) and pseudo-elements (`&::…`)
    "selector-nested-pattern": [
      "^&[:\\[]",
      {
        splitList: true,
        message:
          "Nest only states and pseudo-elements (`&:…`, `&[…]`); move this rule to the root.",
      },
    ],
    // Tokens, own properties, pseudo-elements (`&::…`), then states (`&[…]`, `&:…`)
    "order/order": [
      "custom-properties",
      "declarations",
      { type: "rule" },
      { type: "rule", selector: /^&(\[|:(?!:))/ },
      { type: "at-rule", name: "keyframes" },
    ],
    // A blank line between the tokens and the ordinary properties, none within either group
    "custom-property-empty-line-before": [
      "always",
      {
        except: ["after-custom-property", "first-nested"],
        ignore: ["after-comment"],
      },
    ],
    "declaration-empty-line-before": [
      "always",
      {
        except: ["after-declaration", "first-nested"],
        ignore: ["after-comment", "inside-single-line-block"],
      },
    ],
    "comment-pattern": [
      "^[A-Z<]",
      { message: "Start a comment with a capital letter." },
    ],
    "@stylistic/max-line-length": 100,
  },
  overrides: [
    {
      // Bare elements and the shared --cds-* and --app-* tokens: no prefix
      files: ["src/style.css"],
      rules: { "local/file-prefix": null },
    },
  ],
};
