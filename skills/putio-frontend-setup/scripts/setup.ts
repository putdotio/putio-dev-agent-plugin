import { spawnSync, type SpawnSyncOptions } from "node:child_process";
import { createHash } from "node:crypto";
import {
  accessSync,
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, platform, tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type Status = "ok" | "missing" | "unprovisioned" | "manual" | "n/a";
export type Row = { item: string; status: Status; fix: string };
export type Verb = "check" | "converge";

export type FontFile = { file: string; path: string; sha256: string; style: string };
export type FontFamily = { aliases: string[]; files: FontFile[] };
export type FontCatalog = { baseUrl: string; families: Record<string, FontFamily> };
export type Mcp = { match: string; endpoint: string | null; probe: string };
export type HumanItem = { item: string; fix: string };
export type Profile = {
  tools: string[];
  github: { auth: "gh" | "proxy"; orgMember: string | null };
  repos: "clone" | "reach";
  initializeSnippet: boolean;
  fonts: string[];
  mcps: string[];
  access: string[];
  human: HumanItem[];
};
export type Catalog = {
  profiles: Record<string, Profile>;
  fonts: FontCatalog;
  mcps: Record<string, Mcp>;
};
export type RepoEntry = { name: string; repo: string; path: string; visibility: string };

const ACCESS_ITEMS = ["age identity", "vault decrypt"];
const PROFILE_NAMES = ["workstation", "sandbox"];
const REGISTRY_URL =
  "https://raw.githubusercontent.com/putdotio/putio-dev-agent-plugin/main/skills/putio-frontend-dev/repos.json";
const VAULT_REPO = "putdotio/putio-frontend-vault";

class CatalogError extends Error {}

function record(value: unknown, at: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new CatalogError(`${at}: expected an object`);
  return value as Record<string, unknown>;
}

function text(value: unknown, at: string): string {
  if (typeof value !== "string" || value === "")
    throw new CatalogError(`${at}: expected a non-empty string`);
  return value;
}

function nullableText(value: unknown, at: string): string | null {
  return value === null ? null : text(value, at);
}

function list<T>(value: unknown, at: string, item: (v: unknown, at: string) => T): T[] {
  if (!Array.isArray(value)) throw new CatalogError(`${at}: expected an array`);
  return value.map((v, i) => item(v, `${at}[${i}]`));
}

export function parseFontCatalog(value: unknown): FontCatalog {
  const root = record(value, "fonts");
  const families: Record<string, FontFamily> = {};
  for (const [name, raw] of Object.entries(record(root.families, "fonts.families"))) {
    const at = `fonts.families.${name}`;
    const family = record(raw, at);
    families[name] = {
      aliases: list(family.aliases, `${at}.aliases`, text),
      files: list(family.files, `${at}.files`, (f, fat) => {
        const file = record(f, fat);
        const sha256 = text(file.sha256, `${fat}.sha256`);
        if (!/^[0-9a-f]{64}$/.test(sha256))
          throw new CatalogError(`${fat}.sha256: expected 64 hex characters`);
        return {
          file: text(file.file, `${fat}.file`),
          path: text(file.path, `${fat}.path`),
          sha256,
          style: text(file.style, `${fat}.style`),
        };
      }),
    };
  }
  return { baseUrl: text(root.baseUrl, "fonts.baseUrl"), families };
}

export function parseMcps(value: unknown): Record<string, Mcp> {
  const mcps: Record<string, Mcp> = {};
  for (const [name, raw] of Object.entries(record(value, "mcps"))) {
    const mcp = record(raw, `mcps.${name}`);
    mcps[name] = {
      match: text(mcp.match, `mcps.${name}.match`),
      endpoint: nullableText(mcp.endpoint, `mcps.${name}.endpoint`),
      probe: text(mcp.probe, `mcps.${name}.probe`),
    };
  }
  return mcps;
}

function flag(value: unknown, at: string): boolean {
  if (typeof value !== "boolean") throw new CatalogError(`${at}: expected a boolean`);
  return value;
}

function reposMode(value: unknown, at: string): Profile["repos"] {
  if (value !== "clone" && value !== "reach")
    throw new CatalogError(`${at}: expected clone or reach`);
  return value;
}

function parseGithub(value: unknown, at: string): Profile["github"] {
  const github = record(value, at);
  const auth = github.auth;
  if (auth !== "gh" && auth !== "proxy") throw new CatalogError(`${at}.auth: expected gh or proxy`);
  return { auth, orgMember: nullableText(github.orgMember, `${at}.orgMember`) };
}

export function parseProfile(
  value: unknown,
  name: string,
  fonts: FontCatalog,
  mcps: Record<string, Mcp>,
): Profile {
  const root = record(value, name);
  const profile: Profile = {
    tools: list(root.tools, `${name}.tools`, text),
    github: parseGithub(root.github, `${name}.github`),
    repos: reposMode(root.repos, `${name}.repos`),
    initializeSnippet: flag(root.initializeSnippet, `${name}.initializeSnippet`),
    fonts: list(root.fonts, `${name}.fonts`, text),
    mcps: list(root.mcps, `${name}.mcps`, text),
    access: list(root.access, `${name}.access`, text),
    human: list(root.human, `${name}.human`, (h, at) => {
      const item = record(h, at);
      return { item: text(item.item, `${at}.item`), fix: text(item.fix, `${at}.fix`) };
    }),
  };
  for (const family of profile.fonts)
    if (!fonts.families[family]) throw new CatalogError(`${name}.fonts: unknown family ${family}`);
  for (const mcp of profile.mcps)
    if (!mcps[mcp]) throw new CatalogError(`${name}.mcps: unknown MCP ${mcp}`);
  for (const access of profile.access)
    if (!ACCESS_ITEMS.includes(access))
      throw new CatalogError(`${name}.access: unknown item ${access}`);
  return profile;
}

export function loadCatalog(dir: string): Catalog {
  const read = (file: string): unknown => JSON.parse(readFileSync(join(dir, file), "utf8"));
  const fonts = parseFontCatalog(read("fonts.json"));
  const mcps = parseMcps(read("mcps.json"));
  const profiles: Record<string, Profile> = {};
  for (const name of PROFILE_NAMES)
    profiles[name] = parseProfile(read(`${name}.json`), name, fonts, mcps);
  return { profiles, fonts, mcps };
}

export function parseRegistry(value: unknown): RepoEntry[] {
  const groups = record(value, "repos.json");
  return Object.entries(groups).flatMap(([group, entries]) =>
    list(entries, `repos.json.${group}`, (e, at) => {
      const entry = record(e, at);
      return {
        name: text(entry.name, `${at}.name`),
        repo: text(entry.repo, `${at}.repo`),
        path: text(entry.path, `${at}.path`),
        visibility: text(entry.visibility, `${at}.visibility`),
      };
    }),
  );
}

export function parseFcList(output: string, families: Record<string, FontFamily>): Set<string> {
  const canonical = new Map<string, string>();
  for (const [name, family] of Object.entries(families)) {
    canonical.set(name, name);
    for (const alias of family.aliases) canonical.set(alias, name);
  }
  const styles = new Set<string>();
  for (const line of output.split("\n")) {
    const sep = line.indexOf(":");
    if (sep < 0) continue;
    const names = line.slice(0, sep).split(",");
    const styleList = line
      .slice(sep + 1)
      .replace(/^style=/, "")
      .split(",");
    for (const name of names) {
      const family = canonical.get(name.trim());
      if (!family) continue;
      for (const style of styleList) styles.add(`${family}\t${style.trim()}`);
    }
  }
  return styles;
}

export function missingFontFiles(
  families: string[],
  catalog: FontCatalog,
  registered: Set<string>,
): { family: string; file: FontFile }[] {
  const missing: { family: string; file: FontFile }[] = [];
  for (const family of families) {
    const hasAny = [...registered].some((entry) => entry.startsWith(`${family}\t`));
    for (const file of catalog.families[family]?.files ?? []) {
      const present = file.style === "*" ? hasAny : registered.has(`${family}\t${file.style}`);
      if (!present) missing.push({ family, file });
    }
  }
  return missing;
}

export function opentypeHeaderMatches(file: string, bytes: Uint8Array): boolean {
  const magic = Buffer.from(bytes.subarray(0, 4)).toString("hex");
  return (
    (file.endsWith(".otf") && magic === "4f54544f") ||
    (file.endsWith(".ttf") && magic === "00010000")
  );
}

export function initializeSnippet(profile: Profile, fonts: FontCatalog): string {
  const files = profile.fonts.flatMap((family) => fonts.families[family]?.files ?? []);
  return [
    "set -euo pipefail",
    "command -v mise >/dev/null || curl -fsSL https://mise.run | sh",
    'export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:$PATH"',
    `mise use -g ${profile.tools.join(" ")}`,
    "command -v fc-cache >/dev/null || sudo apt-get install -y fontconfig",
    'fonts="$HOME/.local/share/fonts/putio"',
    'mkdir -p "$fonts"',
    "font() {",
    '  if [ -f "$fonts/$1" ] && echo "$3  $fonts/$1" | sha256sum -c --status; then return; fi',
    '  tmp="$(mktemp)"',
    '  curl -fsSL "$2" -o "$tmp"',
    '  echo "$3  $tmp" | sha256sum -c --status',
    '  install -m 0644 "$tmp" "$fonts/$1"',
    '  rm -f "$tmp"',
    "}",
    ...files.map((f) => `font ${f.file} ${fonts.baseUrl}/${f.path} ${f.sha256}`),
    'fc-cache -f "$fonts"',
  ].join("\n");
}

export function formatTable(rows: Row[]): string {
  const all = [{ item: "item", status: "status", fix: "fix" }, ...rows];
  const w0 = Math.max(...all.map((r) => r.item.length));
  const w1 = Math.max(...all.map((r) => r.status.length));
  return all
    .map((r) => `${r.item.padEnd(w0)}  ${r.status.padEnd(w1)}  ${r.fix}`.trimEnd())
    .join("\n");
}

function run(
  cmd: string,
  args: string[],
  options: SpawnSyncOptions = {},
): { code: number; stdout: string } {
  const result = spawnSync(cmd, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    ...options,
  });
  return {
    code: result.status ?? 1,
    stdout: typeof result.stdout === "string" ? result.stdout : "",
  };
}

function have(cmd: string): boolean {
  return (process.env.PATH ?? "").split(delimiter).some((dir) => {
    try {
      accessSync(join(dir, cmd), constants.X_OK);
      return true;
    } catch {
      return false;
    }
  });
}

function usable(cmd: string): boolean {
  return have(cmd) && run(cmd, ["--version"], { timeout: 20_000 }).code === 0;
}

function expandHome(path: string): string {
  return path.replace(/^~(?=\/|$)/, homedir());
}

export class Setup {
  readonly rows: Row[] = [];
  readonly profile: Profile;
  readonly mac = platform() === "darwin";
  readonly work = mkdtempSync(join(tmpdir(), "putio-frontend-setup-"));
  readonly catalog: Catalog;
  readonly profileName: string;
  readonly verb: Verb;
  registry: RepoEntry[] | null = null;

  constructor(catalog: Catalog, profileName: string, verb: Verb) {
    const profile = catalog.profiles[profileName];
    if (!profile) throw new CatalogError(`unknown profile ${profileName}`);
    this.catalog = catalog;
    this.profileName = profileName;
    this.verb = verb;
    this.profile = profile;
  }

  row(item: string, status: Status, fix = "-"): void {
    this.rows.push({ item, status, fix });
  }

  union<T>(pick: (p: Profile) => T[]): T[] {
    return [...new Set(Object.values(this.catalog.profiles).flatMap(pick))];
  }

  tools(): void {
    if (usable("mise")) this.row("tool mise", "ok");
    else
      this.row("tool mise", "missing", "install mise: https://mise.jdx.dev/getting-started.html");
    const install = `mise use -g ${this.profile.tools.join(" ")}`;
    let missing = this.profile.tools.filter((t) => !usable(t));
    if (missing.length > 0 && this.verb === "converge" && have("mise")) {
      run("mise", ["use", "-g", ...missing], { stdio: ["ignore", "inherit", "inherit"] });
      missing = this.profile.tools.filter((t) => !usable(t));
    }
    for (const tool of this.union((p) => p.tools)) {
      if (!this.profile.tools.includes(tool)) this.row(`tool ${tool}`, "n/a");
      else if (missing.includes(tool)) this.row(`tool ${tool}`, "missing", install);
      else this.row(`tool ${tool}`, "ok");
    }
  }

  github(): void {
    const { auth, orgMember } = this.profile.github;
    if (auth === "proxy") this.row("gh signed in", "n/a");
    else if (!have("gh")) this.row("gh signed in", "missing", "install gh first");
    else if (run("gh", ["auth", "status", "--active", "--hostname", "github.com"]).code !== 0)
      this.row("gh signed in", "missing", "gh auth login --web");
    else this.row("gh signed in", "ok");
    if (!orgMember) {
      this.row("gh org member", "n/a");
      return;
    }
    const state = have("gh")
      ? run("gh", ["api", `user/memberships/orgs/${orgMember}`, "--jq", ".state"]).stdout.trim()
      : "";
    if (state === "active") this.row(`gh ${orgMember} member`, "ok");
    else
      this.row(
        `gh ${orgMember} member`,
        "missing",
        `gh auth login --web with an active ${orgMember} member account`,
      );
  }

  repoTarget(entry: RepoEntry): string {
    return expandHome(entry.path);
  }

  repoReachable(entry: RepoEntry): boolean {
    if (this.profile.github.auth === "gh")
      return run("gh", ["api", `repos/${entry.repo}`, "--silent"]).code === 0;
    return (
      run("git", ["ls-remote", "--exit-code", `https://github.com/${entry.repo}.git`, "HEAD"], {
        timeout: 30_000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      }).code === 0
    );
  }

  async loadRegistry(): Promise<RepoEntry[]> {
    const local = process.env.PUTIO_REPOS_JSON;
    if (local) return parseRegistry(JSON.parse(readFileSync(local, "utf8")));
    const response = await fetch(REGISTRY_URL, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`GET ${REGISTRY_URL}: HTTP ${response.status}`);
    return parseRegistry(await response.json());
  }

  async repos(): Promise<void> {
    const client = this.profile.github.auth === "gh" ? "gh" : "git";
    if (!have(client)) {
      this.row("repos", "missing", `install ${client} first`);
      return;
    }
    try {
      this.registry = await this.loadRegistry();
    } catch (error) {
      this.row(
        "repos",
        "missing",
        `registry: ${error instanceof Error ? error.message : String(error)}`,
      );
      return;
    }
    const total = this.registry.length;
    if (total === 0) {
      this.row("repos", "missing", "registry has no entries");
      return;
    }
    if (this.profile.repos === "reach") {
      let reachable = 0;
      for (const entry of this.registry) {
        if (entry.visibility !== "private" || this.repoReachable(entry)) reachable++;
        else
          this.row(
            `repo ${entry.repo}`,
            "unprovisioned",
            "human: grant this machine's GitHub access to the repo",
          );
      }
      this.row(
        `repos reachable (${reachable}/${total})`,
        reachable === total ? "ok" : "unprovisioned",
        reachable === total ? "-" : "see repo rows",
      );
      return;
    }
    let cloned = 0;
    for (const entry of this.registry) {
      const target = this.repoTarget(entry);
      if (entry.visibility === "private" && !this.repoReachable(entry)) {
        this.row(
          `repo ${entry.repo}`,
          "unprovisioned",
          "human: ask a put.io GitHub admin for access",
        );
        continue;
      }
      if (existsSync(join(target, ".git"))) {
        cloned++;
        continue;
      }
      if (this.verb === "converge" && run("gh", ["repo", "clone", entry.repo, target]).code === 0) {
        cloned++;
        continue;
      }
      this.row(`repo ${entry.repo}`, "missing", `gh repo clone ${entry.repo} ${entry.path}`);
    }
    this.row(
      `repos cloned (${cloned}/${total})`,
      cloned === total ? "ok" : "missing",
      cloned === total ? "-" : "see repo rows",
    );
  }

  fontDir(): string {
    return this.mac
      ? join(homedir(), "Library", "Fonts")
      : join(homedir(), ".local", "share", "fonts", "putio");
  }

  registeredStyles(): Set<string> {
    const families = this.catalog.fonts.families;
    if (this.mac) {
      const names = Object.entries(families).flatMap(([name, f]) => [name, ...f.aliases]);
      const script = `ObjC.import("AppKit");const m=$.NSFontManager.sharedFontManager;const out=[];for(const f of ${JSON.stringify(names)}){const mem=m.availableMembersOfFontFamily(f);if(mem.isNil())continue;out.push(f+":"+ObjC.deepUnwrap(mem).map(x=>x[1]).join(","))}out.join("\\n")`;
      return parseFcList(run("osascript", ["-l", "JavaScript", "-e", script]).stdout, families);
    }
    return parseFcList(run("fc-list", [":", "family", "style"]).stdout, families);
  }

  async installFont(file: FontFile): Promise<string | null> {
    const url = `${this.catalog.fonts.baseUrl}/${file.path}`;
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    } catch (error) {
      return `GET ${url}: ${error instanceof Error ? error.message : String(error)}`;
    }
    if (!response.ok) return `GET ${url}: HTTP ${response.status}`;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== file.sha256) return `${file.file}: sha256 ${sha256} does not match the pin`;
    if (!opentypeHeaderMatches(file.file, bytes)) return `${file.file}: unexpected OpenType header`;
    const staged = join(this.work, file.file);
    writeFileSync(staged, bytes, { mode: 0o644 });
    mkdirSync(this.fontDir(), { recursive: true });
    copyFileSync(staged, join(this.fontDir(), file.file));
    return null;
  }

  async fonts(): Promise<void> {
    if (!this.mac && !have("fc-list")) {
      for (const family of this.profile.fonts)
        this.row(`font ${family}`, "missing", "install fontconfig");
      return;
    }
    let missing = missingFontFiles(this.profile.fonts, this.catalog.fonts, this.registeredStyles());
    const errors = new Map<string, string>();
    if (this.verb === "converge" && missing.length > 0) {
      for (const { family, file } of missing) {
        const error = await this.installFont(file);
        if (error) errors.set(family, error);
      }
      if (!this.mac) run("fc-cache", ["-f", this.fontDir()]);
      for (let attempt = 0; attempt < 10; attempt++) {
        missing = missingFontFiles(this.profile.fonts, this.catalog.fonts, this.registeredStyles());
        if (missing.length === 0) break;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
    for (const family of this.union((p) => p.fonts)) {
      if (!this.profile.fonts.includes(family)) {
        this.row(`font ${family}`, "n/a");
        continue;
      }
      const styles = missing.filter((m) => m.family === family).map((m) => m.file.style);
      if (styles.length === 0) this.row(`font ${family}`, "ok");
      else
        this.row(
          `font ${family}`,
          "missing",
          errors.get(family) ?? `converge (missing: ${styles.join(", ")})`,
        );
    }
  }

  async mcps(): Promise<void> {
    const listed =
      process.env.CLAUDECODE === "1" && have("claude")
        ? run("claude", ["mcp", "list"], { timeout: 60_000 }).stdout
        : "";
    for (const name of this.union((p) => p.mcps)) {
      if (!this.profile.mcps.includes(name)) {
        this.row(`mcp ${name}`, "n/a");
        continue;
      }
      const mcp = this.catalog.mcps[name];
      if (!mcp) continue;
      if (mcp.endpoint) {
        const status = await fetch(mcp.endpoint, { signal: AbortSignal.timeout(10_000) }).then(
          (r) => r.status,
          () => 0,
        );
        if (status === 401 || status === 403 || (status >= 200 && status < 300))
          this.row(`mcp ${name} endpoint`, "ok");
        else
          this.row(
            `mcp ${name} endpoint`,
            "missing",
            `check network access to ${mcp.endpoint} (HTTP ${status})`,
          );
      }
      const lines = listed.split("\n").filter((l) => l.toLowerCase().includes(mcp.match));
      if (lines.some((l) => l.includes("Connected")))
        this.row(`mcp ${name}`, "manual", `agent: ${mcp.probe}`);
      else if (lines.length > 0)
        this.row(`mcp ${name}`, "missing", `claude: run /mcp and authenticate ${name}`);
      else this.row(`mcp ${name}`, "manual", `agent: ${mcp.probe}`);
    }
  }

  ageIdentityFile(): string {
    if (process.env.SOPS_AGE_KEY_FILE) return process.env.SOPS_AGE_KEY_FILE;
    if (this.mac)
      return join(homedir(), "Library", "Application Support", "sops", "age", "keys.txt");
    return join(
      process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"),
      "sops",
      "age",
      "keys.txt",
    );
  }

  hasAgeIdentity(): boolean {
    if (process.env.SOPS_AGE_KEY) return true;
    try {
      return statSync(this.ageIdentityFile()).isFile();
    } catch {
      return false;
    }
  }

  vaultPayloads(root: string): string[] {
    const dir = join(root, "secrets");
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.sops\.[a-z]+$/.test(f))
      .map((f) => join(dir, f));
  }

  access(): void {
    const identity = this.hasAgeIdentity();
    for (const item of ACCESS_ITEMS) {
      if (!this.profile.access.includes(item)) {
        this.row(item, "n/a");
        continue;
      }
      if (item === "age identity") {
        if (identity) this.row(item, "ok");
        else
          this.row(
            item,
            "unprovisioned",
            "human: follow the putio-frontend-vault README to create an identity and request access",
          );
        continue;
      }
      const vault = this.registry?.find((r) => r.repo === VAULT_REPO);
      const root = vault ? this.repoTarget(vault) : null;
      if (!root || !existsSync(join(root, ".git"))) {
        this.row(item, "missing", `clone ${VAULT_REPO} first`);
        continue;
      }
      if (!have("sops") || !identity) {
        this.row(item, "unprovisioned", "needs sops and an age identity");
        continue;
      }
      const payloads = this.vaultPayloads(root);
      const readable = payloads.filter(
        (file) =>
          run("sops", ["decrypt", file], { stdio: ["ignore", "ignore", "ignore"] }).code === 0,
      ).length;
      if (readable > 0) this.row(`${item} (${readable}/${payloads.length})`, "ok");
      else this.row(item, "unprovisioned", "human: ask a vault admin to grant this age identity");
    }
  }

  human(): void {
    const own = new Map(this.profile.human.map((h) => [h.item, h]));
    for (const item of this.union((p) => p.human.map((h) => h.item))) {
      const entry = own.get(item);
      this.row(item, entry ? "manual" : "n/a", entry ? entry.fix : "-");
    }
  }

  async run(): Promise<number> {
    try {
      this.tools();
      this.github();
      await this.repos();
      await this.fonts();
      await this.mcps();
      this.access();
      this.human();
    } finally {
      rmSync(this.work, { recursive: true, force: true });
    }
    console.log(`profile ${this.profileName}, ${this.verb}`);
    console.log(formatTable(this.rows));
    if (this.verb === "converge" && this.profile.initializeSnippet) {
      console.log(
        "\nAdd to the Capy initialize script so every new machine gets the tools and fonts:\n",
      );
      console.log(initializeSnippet(this.profile, this.catalog.fonts));
    }
    return this.rows.some((r) => r.status === "missing" || r.status === "unprovisioned") ? 1 : 0;
  }
}

export function parseArgs(argv: string[]): { profile: string; verb: Verb } | null {
  const [profile, verb = "check", ...rest] = argv;
  if (!profile || !PROFILE_NAMES.includes(profile) || rest.length > 0) return null;
  if (verb !== "check" && verb !== "converge") return null;
  return { profile, verb };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args) {
    console.error(`usage: setup.ts <${PROFILE_NAMES.join("|")}> [check|converge]`);
    process.exit(2);
  }
  const miseShims = join(
    process.env.MISE_DATA_DIR ?? join(homedir(), ".local", "share", "mise"),
    "shims",
  );
  process.env.PATH = `${miseShims}${delimiter}${process.env.PATH ?? ""}`;
  const catalog = loadCatalog(join(dirname(fileURLToPath(import.meta.url)), "..", "catalog"));
  process.exit(await new Setup(catalog, args.profile, args.verb).run());
}

if (import.meta.main) await main();
