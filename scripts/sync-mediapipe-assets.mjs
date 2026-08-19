// Copies the MediaPipe WASM runtime into public/ so FaceLandmarker loads from
// our origin instead of a CDN. ~34 MB, gitignored — regenerate after install.
import { cp, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules/@mediapipe/tasks-vision/wasm");
const target = join(root, "public/mediapipe/wasm");

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(source))) {
  console.error(
    "[mediapipe] @mediapipe/tasks-vision is not installed — run npm install.",
  );
  process.exit(1);
}

await mkdir(dirname(target), { recursive: true });
await cp(source, target, { recursive: true });
console.log(`[mediapipe] WASM runtime synced to ${target}`);
