import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readGitHead, resolveSiteVersion } from "../../scripts/site-version";

const SHA = "571ce814ffa71375b96f3febdae2ccd70bb4cdab";
const repo = (files: Record<string, string>) => {
  const root = mkdtempSync(join(tmpdir(), "site-version-"));
  for (const [path, body] of Object.entries(files)) {
    const full = join(root, ".git", path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, body);
  }
  return root;
};
const noGit = () => null;
const at = new Date("2026-12-13T21:42:05Z");

describe("site_version: the build's version", () => {
  it("prefers SITE_VERSION, then git, then .git read by hand, then the build time", () => {
    const root = repo({ HEAD: "ref: refs/heads/main\n", "refs/heads/main": `${SHA}\n` });
    expect(resolveSiteVersion(root, { SITE_VERSION: "abc1234" }, at, noGit)).toBe("abc1234");
    expect(resolveSiteVersion(root, {}, at, () => "1234567")).toBe("1234567");
    expect(resolveSiteVersion(root, {}, at, noGit)).toBe("571ce81");
    expect(resolveSiteVersion(mkdtempSync(join(tmpdir(), "no-git-")), {}, at, noGit)).toBe("build-2026-12-13T21:42Z");
  });

  it("reads a detached HEAD, a packed ref, and gives up on anything else", () => {
    expect(readGitHead(repo({ HEAD: `${SHA}\n` }))).toBe("571ce81");
    expect(readGitHead(repo({ HEAD: "ref: refs/heads/main\n", "packed-refs": `# pack-refs\n${SHA} refs/heads/main\n` }))).toBe("571ce81");
    expect(readGitHead(repo({ HEAD: "ref: refs/heads/gone\n" }))).toBeNull();
    expect(readGitHead(repo({ HEAD: "garbage\n" }))).toBeNull();
  });
});
