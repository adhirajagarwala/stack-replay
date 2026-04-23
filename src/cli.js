import { promises as fs } from "node:fs";
import path from "node:path";
import { createSnapshot } from "./capture.js";
import { diffSnapshots } from "./diff.js";

async function main() {
  const [, , command, firstArg, secondArg] = process.argv;

  if (command === "capture") {
    const outputPath = firstArg || "replays/latest.json";
    const snapshot = createSnapshot();
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    console.log(`Captured replay snapshot to ${outputPath}`);
    return;
  }

  if (command === "diff") {
    const left = JSON.parse(await fs.readFile(firstArg, "utf8"));
    const right = JSON.parse(await fs.readFile(secondArg, "utf8"));
    console.log(JSON.stringify(diffSnapshots(left, right), null, 2));
    return;
  }

  console.log("Usage: node src/cli.js capture <file> | diff <left> <right>");
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
