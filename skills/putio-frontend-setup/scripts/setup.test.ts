import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  formatTable,
  loadCatalog,
  missingFontFiles,
  opentypeHeaderMatches,
  parseArgs,
  parseFcList,
  parseProfile,
  parseRegistry,
} from "./setup.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = loadCatalog(join(root, "catalog"));

test("catalog keeps vault access on workstation only", () => {
  assert.deepEqual(catalog.profiles.workstation?.access, ["age identity", "vault decrypt"]);
  assert.deepEqual(catalog.profiles.devbox?.access, []);
  assert.ok(!catalog.profiles.devbox?.tools.includes("age"));
  assert.ok(!catalog.profiles.devbox?.tools.includes("sops"));
});

test("both profiles get the same MCPs and fonts", () => {
  assert.deepEqual(catalog.profiles.devbox?.mcps, catalog.profiles.workstation?.mcps);
  assert.deepEqual(catalog.profiles.devbox?.fonts, catalog.profiles.workstation?.fonts);
});

test("catalog installs one Berkeley Mono file", () => {
  assert.equal(catalog.fonts.families["Berkeley Mono"]?.files.length, 1);
});

test("profile rejects an unknown font family", () => {
  assert.throws(
    () =>
      parseProfile(
        {
          tools: [],
          githubOrgMember: null,
          fonts: ["Comic Sans"],
          mcps: [],
          access: [],
          human: [],
        },
        "x",
        catalog.fonts,
        catalog.mcps,
      ),
    /unknown family/,
  );
});

test("profile rejects an unknown access item", () => {
  assert.throws(
    () =>
      parseProfile(
        {
          tools: [],
          githubOrgMember: null,
          fonts: [],
          mcps: [],
          access: ["root shell"],
          human: [],
        },
        "x",
        catalog.fonts,
        catalog.mcps,
      ),
    /unknown item/,
  );
});

test("args require an explicit profile", () => {
  assert.equal(parseArgs([]), null);
  assert.equal(parseArgs(["check"]), null);
  assert.equal(parseArgs(["workstation", "fix"]), null);
  assert.deepEqual(parseArgs(["devbox"]), { profile: "devbox", verb: "check" });
  assert.deepEqual(parseArgs(["workstation", "converge"]), {
    profile: "workstation",
    verb: "converge",
  });
});

test("fc-list output maps aliases and comma lists", () => {
  const styles = parseFcList(
    [
      "GT America:style=Thin",
      "GT America:style=Bold Italic,Italic",
      "Berkeley Mono Variable:style=Regular",
      "DejaVu Sans:style=Book",
      "",
    ].join("\n"),
    catalog.fonts.families,
  );
  assert.ok(styles.has("GT America\tThin"));
  assert.ok(styles.has("GT America\tBold Italic"));
  assert.ok(styles.has("Berkeley Mono\tRegular"));
  assert.ok(![...styles].some((s) => s.startsWith("DejaVu")));
});

test("missing font files lists only unregistered styles", () => {
  const registered = new Set(["GT America\tThin", "Berkeley Mono\tOblique"]);
  const missing = missingFontFiles(["GT America", "Berkeley Mono"], catalog.fonts, registered);
  assert.equal(missing.length, 9);
  assert.ok(missing.every((m) => m.family === "GT America" && m.file.style !== "Thin"));
});

test("OpenType header must match the file extension", () => {
  assert.ok(opentypeHeaderMatches("a.otf", Uint8Array.from([0x4f, 0x54, 0x54, 0x4f])));
  assert.ok(opentypeHeaderMatches("a.ttf", Uint8Array.from([0x00, 0x01, 0x00, 0x00])));
  assert.ok(!opentypeHeaderMatches("a.ttf", Uint8Array.from([0x4f, 0x54, 0x54, 0x4f])));
  assert.ok(!opentypeHeaderMatches("a.otf", new TextEncoder().encode("<htm")));
});

test("registry parses the frontend repos.json", async () => {
  const { readFile } = await import("node:fs/promises");
  const entries = parseRegistry(
    JSON.parse(await readFile(join(root, "..", "putio-frontend-dev", "repos.json"), "utf8")),
  );
  assert.ok(
    entries.some((e) => e.repo === "putdotio/putio-frontend-vault" && e.visibility === "private"),
  );
});

test("table aligns columns", () => {
  assert.equal(
    formatTable([{ item: "tool gh", status: "ok", fix: "-" }]),
    "item     status  fix\ntool gh  ok      -",
  );
});
