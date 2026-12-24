// The three options of the commands that can SEND something to Apple (`pages`, `nominate`):
//   --only <folder>    one page or nomination instead of every one there is
//   --submit           send it (to App Review, or to Apple's editors); without it the work stops at a draft
//   --from-git <ref>   take the files as they were at that commit, to put a published version back
const SENDING = ["pages", "nominate"];

function valueOf(argv, flag) {
  const i = argv.indexOf(flag);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  // `--from-git --apply` would otherwise read "--apply" as a commit, or drop the option and write today's files.
  if (!v || v.startsWith("-")) throw new Error(`vydanne: ${flag} needs a value`);
  return v;
}

export function sendOptions(argv) {
  return { only: valueOf(argv, "--only"), submit: argv.includes("--submit"), fromGit: valueOf(argv, "--from-git") };
}

/** A command that ignored one of these would do something else than it was asked, so it is refused instead. */
export function checkSendOptions(options, command) {
  if (SENDING.includes(command)) return;
  const given = [options.only && "--only", options.submit && "--submit", options.fromGit && "--from-git"].filter(Boolean);
  if (given.length) throw new Error(`vydanne: ${given.join(", ")} only works with ${SENDING.join(" and ")}, not '${command}'`);
}
