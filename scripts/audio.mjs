import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  copyFileSync,
  writeFileSync,
} from "node:fs";
import ESpeakNg from "espeak-ng";
import { lessons, words } from "../dist/course.js";

const rate = 22050;
const bytesPerSample = 2;
const folder = "dist/audio";
const work = mkdtempSync("audio-build-");
const raw = work + "/line.pcm";

async function speak(text) {
  const engine = await ESpeakNg({
    arguments: [
      "-v",
      "eo",
      "-s",
      "139",
      "-w",
      "line.wav",
      text.replace(/^— /, ""),
    ],
  });
  const wav = Buffer.from(engine.FS.readFile("line.wav"));
  // Only concatenate the mono, 16-bit PCM layout produced by this eSpeak build.
  if (
    wav.toString("ascii", 36, 40) !== "data" ||
    wav.readUInt16LE(20) !== 1 ||
    wav.readUInt16LE(22) !== 1 ||
    wav.readUInt32LE(24) !== rate ||
    wav.readUInt16LE(34) !== 16 ||
    wav.length <= 44
  ) {
    throw new Error("Unexpected eSpeak WAV format");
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
      "48k",
      work + "/" + name + ".mp3",
    ],
    { stdio: "inherit" },
  );
}

try {
  const timings = [];
  for (const [i, lesson] of lessons.entries()) {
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
    timings.push("  [" + starts.join(", ") + "],");
  }
  for (const word of words) encode(word, await speak(word));
  mkdirSync(folder, { recursive: true });
  for (const name of [...words, ...lessons.map((_, i) => "lesson" + i)]) {
    copyFileSync(work + "/" + name + ".mp3", folder + "/" + name + ".mp3");
  }
  writeFileSync(
    "dist/timing.js",
    "export const timing = [\n" + timings.join("\n") + "\n];\n",
  );
  console.log(
    "Rendered %d lessons and %d words.",
    lessons.length,
    words.length,
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
