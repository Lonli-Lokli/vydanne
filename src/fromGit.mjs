import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * A folder as it was at a commit, unpacked beside the system's temporary files: `{ dir, commit, done }`, `done`
 * removing it. The working tree is never touched, so putting an old page back cannot lose today's edits.
 */
export function folderAt(dir, ref) {
  const git = (args) => spawnSync("git", args, { maxBuffer: 1024 ** 3 });
  const commit = git(["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`]);
  if (commit.status !== 0) throw new Error(`vydanne: '${ref}' is not a commit in this repository`);
  const sha = commit.stdout.toString().trim();
  const rel = path.relative(process.cwd(), path.resolve(dir));
  const tar = git(["archive", "--format=tar", sha, "--", rel]);
  if (tar.status !== 0) throw new Error(`vydanne: there is no ${rel} at ${ref}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vydanne-"));
  const done = () => fs.rmSync(tmp, { recursive: true, force: true });
  const out = spawnSync("tar", ["-xf", "-", "-C", tmp], { input: tar.stdout });
  if (out.status !== 0) {
    done();
    throw new Error(`vydanne: could not unpack ${rel} at ${ref}`);
  }
  return { dir: path.join(tmp, rel), commit: sha.slice(0, 9), done };
}
