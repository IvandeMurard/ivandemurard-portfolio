// The build's version, sent with each feedback message as site_version (src/lib/feedback.ts).
// In order: SITE_VERSION from the build environment; `git rev-parse`; the commit read from .git/ by hand (a host can
// keep the .git folder without the git binary); else the build time, "build-YYYY-MM-DDTHH:MMZ", so builds still differ.
// A 7-character hash means a commit; a "build-" value means the host had no git history to read.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const short = (sha: string) => (/^[0-9a-f]{40}$/.test(sha) ? sha.slice(0, 7) : null);

/** The HEAD commit read from a .git folder without git: HEAD, then the loose ref, then packed-refs. */
export const readGitHead = (root: string): string | null => {
  const dir = join(root, ".git");
  try {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) return null;
    const head = readFileSync(join(dir, "HEAD"), "utf8").trim();
    const ref = head.match(/^ref: (.+)$/)?.[1];
    if (!ref) return short(head);
    const loose = join(dir, ref);
    if (existsSync(loose)) return short(readFileSync(loose, "utf8").trim());
    const packed = join(dir, "packed-refs");
    if (!existsSync(packed)) return null;
    const line = readFileSync(packed, "utf8").split("\n").find((l) => l.endsWith(` ${ref}`));
    return line ? short(line.split(" ")[0]) : null;
  } catch {
    return null;
  }
};

const gitRevParse = (root: string): string | null => {
  try {
    const out = execSync("git rev-parse --short=7 HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return /^[0-9a-f]{7}$/.test(out) ? out : null;
  } catch {
    return null;
  }
};

export const resolveSiteVersion = (
  root: string,
  env: Record<string, string | undefined> = process.env,
  now: Date = new Date(),
  revParse: (root: string) => string | null = gitRevParse,
): string =>
  env.SITE_VERSION?.trim() || revParse(root) || readGitHead(root) || `build-${now.toISOString().slice(0, 16)}Z`;
