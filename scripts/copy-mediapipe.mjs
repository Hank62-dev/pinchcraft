// Chép WASM của MediaPipe vào public/ để app tự phục vụ, không phụ thuộc CDN.
import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../node_modules/@mediapipe/tasks-vision/wasm', import.meta.url));
const to = fileURLToPath(new URL('../public/mediapipe', import.meta.url));
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
