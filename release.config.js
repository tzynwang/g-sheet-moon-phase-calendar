// Release rules for the commit format "[type] subject", or "[type!] subject" if breaking
export default {
  branches: ["master"],
  tagFormat: "v-${version}",
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      {
        parserOpts: {
          headerPattern: /^\[(\w+)!?\] (.*)$/,
          headerCorrespondence: ["type", "subject"],
          breakingHeaderPattern: /^\[(\w+)(!)\] (.*)$/,
        },
      },
    ],
    // Only updates the version in package.json, because the package is private
    "@semantic-release/npm",
    [
      "@semantic-release/git",
      {
        assets: ["package.json", "package-lock.json"],
        message: "[chore] release ${nextRelease.version}",
      },
    ],
  ],
};
