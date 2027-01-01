import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  copyFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { lessons, words } from "../dist/course.js";

import { timing } from "../dist/timing.js";

// Reviewed recordings include manual edits. Only replace explicit targets.
const names = [...words, ...lessons.map((_, i) => "lesson" + i)];
const args = process.argv.slice(2);
const selected = new Set(args.length === 1 && args[0] === "--all" ? names : args);
if (!selected.size || [...selected].some(id => !names.includes(id))) {
  throw Error("Specify recording IDs, e.g. npm run audio -- lesson0 mondo, or --all");
}

const engine = resolve(process.env.VOCO_DIR || "../voco", "motor.mjs");
const { synthesize } = await import(pathToFileURL(engine).href);

const rate = 22050;
const bytesPerSample = 2;
const folder = "dist/audio";
const work = mkdtempSync("audio-build-");
const raw = work + "/line.pcm";

async function speak(text, speed = 0.94) {
  // Reuse a single Voĉo MC Speech session across all lines and words.
  const wav = Buffer.from(await synthesize(text.replace(/^—\s*/, ""), speed));
  if (
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE" ||
    wav.readUInt32LE(40) !== wav.length - 44 ||
    wav.toString("ascii", 36, 40) !== "data" ||
    wav.readUInt16LE(20) !== 1 ||
    wav.readUInt16LE(22) !== 1 ||
    wav.readUInt32LE(24) !== rate ||
    wav.readUInt16LE(34) !== 16 ||
    wav.length <= 44
  ) {
    throw new Error("Unexpected Voĉo WAV format");
  }
  return wav.subarray(44);
}

function encode(name, pcm) {
  writeFileSync(raw, pcm);
  execFileSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-nostdin",
      "-y",
      "-f",
      "s16le",
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-i",
      raw,
      "-b:a",
      "80k",
      work + "/" + name + ".mp3",
    ],
    { stdio: "inherit" },
  );
}

try {
  const timings = [];
  for (const [i, lesson] of lessons.entries()) {
    if (!selected.has("lesson" + i)) {
      if (timing[i]?.length !== lesson.sentences.length)
        throw Error("Include lesson" + i + " to rebuild its timestamps");
      timings.push("  [" + timing[i].map(n => n || "0.0").join(", ") + "],");
      continue;
    }
    const segments = [];
    const starts = [];
    let length = 0;
    for (const [text] of lesson.sentences) {
      starts.push(
        (length / (rate * bytesPerSample)).toFixed(3).replace(/0{1,2}$/, ""),
      );
      const audio = await speak(text);
      length += audio.length;
      segments.push(audio);
    }
    encode("lesson" + i, Buffer.concat(segments));
    console.log("Lesson", i + 1, length / (rate * bytesPerSample));
    timings.push("  [" + starts.join(", ") + "],");
  }
  for (const word of words) if (selected.has(word)) encode(word, await speak(word, 0.88));
  mkdirSync(folder, { recursive: true });
  for (const name of selected) {
    copyFileSync(work + "/" + name + ".mp3", folder + "/" + name + ".mp3");
  }
  writeFileSync(
    "dist/timing.js",
    "export const timing = [\n" + timings.join("\n") + "\n];\n",
  );
  console.log("Rendered", [...selected].join(", "));
} finally {
  rmSync(work, { recursive: true, force: true });
}
