import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const dir = "skills/putio-frontend-dev/references/played-state";
const traceDir = join(dir, "traces");
const failures = [];

function scenarios() {
  const doc = readFileSync(`${dir}.md`, "utf8");
  const table = doc.split("## Scenarios")[1] ?? "";
  return table
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()))
    .map(([name, , , expect]) => ({ name, expect }));
}

function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function parseExpect(expect) {
  const result = { writes: undefined, start: undefined };
  for (const part of expect.split(",").map((p) => p.trim())) {
    const start = /^starts at (\d+)$/.exec(part);
    const writes = /^writes (\d+)$/.exec(part);
    if (start) result.start = Number(start[1]);
    else if (part === "no write") result.writes = [];
    else if (writes) result.writes = [Number(writes[1])];
    else if (/^\d+$/.test(part) && result.writes) result.writes.push(Number(part));
    else throw new Error(`unreadable Expect: ${expect}`);
  }
  return result;
}

function replay(file) {
  const steps = readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  let { stored, pos } = steps[0].state;
  let start;
  let moved = false;
  const writes = [];
  for (const { action, state = {} } of steps.slice(1)) {
    if (state.pos !== undefined) pos = state.pos;
    if (action === "Progress" || action === "Seek") moved = true;
    if ((action === "Open" || action === "DurationReported") && !moved) start = pos;
    if (state.stored !== undefined && state.stored !== stored) writes.push(state.stored);
    if (state.stored !== undefined) stored = state.stored;
  }
  return { writes, start };
}

function checkTable() {
  const rows = scenarios();
  const files = new Set(readdirSync(traceDir).filter((f) => f.endsWith(".jsonl")));
  for (const { name, expect } of rows) {
    const file = `${slug(name)}.jsonl`;
    if (!files.delete(file)) {
      failures.push(`${name}: no trace ${join(traceDir, file)}`);
      continue;
    }
    const want = parseExpect(expect);
    const got = replay(join(traceDir, file));
    if (want.writes && want.writes.join() !== got.writes.join())
      failures.push(`${name}: table writes ${want.writes.join(", ") || "nothing"}, trace writes ${got.writes.join(", ") || "nothing"}`);
    if (want.start !== undefined && want.start !== got.start)
      failures.push(`${name}: table starts at ${want.start}, trace starts at ${got.start}`);
  }
  for (const file of files) failures.push(`${file}: no Scenarios row`);
  return rows.length;
}

function everystate(args, expected) {
  const run = spawnSync("everystate", args, { cwd: dir, encoding: "utf8" });
  if (run.status !== expected)
    failures.push(`everystate ${args.join(" ")}: exit ${run.status}, want ${expected}\n${run.stdout}${run.stderr}`);
}

const rows = checkTable();
if (process.argv.includes("--model")) {
  everystate(["PlayedState.tla"], 0);
  everystate(["-config", "PlayedStateBroken.cfg", "PlayedState.tla"], 12);
  for (const file of readdirSync(traceDir).filter((f) => f.endsWith(".jsonl")))
    everystate(["conform", "-trace", join("traces", file), "PlayedState.tla"], 0);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`played-state: ${rows} scenarios match their traces${process.argv.includes("--model") ? "; model, negative control and traces checked" : ""}`);
