import stylelint from "stylelint";

const {
  createPlugin,
  utils: { report, ruleMessages },
} = stylelint;

/** Report a stylesheet whose root holds more than one rule. */
const oneRootRule = createPlugin(
  "local/one-root-rule",
  (enabled) => (root, result) => {
    if (!enabled) return;
    const rootRules = root.nodes.filter((node) => node.type === "rule");
    for (const extra of rootRules.slice(1)) {
      report({
        ruleName: "local/one-root-rule",
        result,
        node: extra,
        message: "Nest this rule inside the file's one root rule.",
      });
    }
  },
);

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

/** The rules from .claude/rules/css.md and comments.md that a linter can check. */
export default {
  ignoreFiles: ["dist/**", "src/preflight.css"],
  plugins: [
    "stylelint-order",
    "@stylistic/stylelint-plugin",
    oneRootRule,
    keyframesLast,
    headerComment,
    filePrefix,
  ],
  rules: {
    "local/one-root-rule": true,
    "local/keyframes-last": true,
    "local/header-comment": true,
    "local/file-prefix": true,
    // Tokens, own properties, children (including `&::` pseudo-elements), then host states (`&[…]`,
    // `&:…`)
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
      // Bare elements and the shared --cds-* and --app-* tokens: several roots, no prefix
      files: ["src/style.css"],
      rules: { "local/one-root-rule": null, "local/file-prefix": null },
    },
  ],
};
