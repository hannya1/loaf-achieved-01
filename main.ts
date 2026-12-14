// Loaf Achieved: A Flour-Dusted Robot's First Sourdough
//
// The entry picture is an AI-generated image (generated in-session with an
// image model, then resized and palette-quantized to a 1024x1024 PNG).
// It is embedded as base64 in image-data.ts so the whole repository stays
// plain text; this program decodes it, validates the PNG structure, and
// writes it to /output/entry.png for the make.fun gate and judge.

import { mkdirSync, writeFileSync } from "node:fs";
import { IMAGE_BASE64 } from "./image-data.ts";

const MAX_BYTES = 1_048_576; // 1 MiB gate limit
const MAX_DIMENSION = 1024; // gate limit per side

function fail(message: string): never {
  throw new Error(`invalid entry image: ${message}`);
}

const png = Buffer.from(IMAGE_BASE64, "base64");

if (png.length === 0) fail("decoded image is empty");
if (png.length > MAX_BYTES) fail(`${png.length} bytes exceeds ${MAX_BYTES}`);

// PNG signature: 89 50 4E 47 0D 0A 1A 0A
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
for (let i = 0; i < signature.length; i++) {
  if (png[i] !== signature[i]) fail("missing PNG signature");
}

// First chunk must be IHDR; width and height are big-endian uint32 at
// offsets 16 and 20 (8 signature + 4 length + 4 type).
const chunkType = png.toString("ascii", 12, 16);
if (chunkType !== "IHDR") fail(`first chunk is ${chunkType}, expected IHDR`);

const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width === 0 || height === 0) fail(`zero dimension ${width}x${height}`);
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`dimensions ${width}x${height} exceed ${MAX_DIMENSION}x${MAX_DIMENSION}`);
}

// A whole PNG ends with the IEND chunk: 00 00 00 00 49 45 4E 44 AE 42 60 82.
// Checking the tail catches a truncated embed before the gate ever sees it.
const iend = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
if (png.length < iend.length) fail("file too short for IEND chunk");
for (let i = 0; i < iend.length; i++) {
  if (png[png.length - iend.length + i] !== iend[i]) {
    fail("missing IEND chunk, PNG may be truncated");
  }
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);

console.log(`wrote /output/entry.png (${width}x${height}, ${png.length} bytes)`);
