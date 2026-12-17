// Generates the extension icons: Agentor's violet, with two points joined by a
// line (the CRM and Agentor). Run after changing the shape or the colours.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const OUT_DIR = resolve(import.meta.dirname, "../assets/icons");
const SIZES = [16, 32, 48, 128];
const GROUND = [122, 43, 224];
const LINK = [255, 255, 255];
const SAMPLES = 4;

// Colour at a point of the unit square, or null outside the rounded square.
function sample(x, y) {
  const corner = 0.22;
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - corner), 0);
  const dy = Math.max(Math.abs(y - 0.5) - (0.5 - corner), 0);
  if (Math.hypot(dx, dy) > corner) return null;
  const onPoint = Math.hypot(Math.abs(x - 0.5) - 0.22, y - 0.5) <= 0.135;
  const onLine = Math.abs(x - 0.5) <= 0.22 && Math.abs(y - 0.5) <= 0.045;
  return onPoint || onLine ? LINK : GROUND;
}

function pixel(size, x, y) {
  const total = [0, 0, 0];
  let covered = 0;
  for (let row = 0; row < SAMPLES; row += 1) {
    for (let column = 0; column < SAMPLES; column += 1) {
      const colour = sample((x + (column + 0.5) / SAMPLES) / size, (y + (row + 0.5) / SAMPLES) / size);
      if (!colour) continue;
      covered += 1;
      colour.forEach((value, index) => { total[index] += value; });
    }
  }
  if (!covered) return [0, 0, 0, 0];
  return [...total.map((value) => Math.round(value / covered)), Math.round((255 * covered) / SAMPLES ** 2)];
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crcTable = chunk.table || (chunk.table = buildCrcTable());
  let crc = 0xffffffff;
  for (const byte of body) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([length, body, checksum]);
}

function buildCrcTable() {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[index] = value >>> 0;
  }
  return table;
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let offset = 0;
  for (let y = 0; y < size; y += 1) {
    raw[offset] = 0;
    offset += 1;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = pixel(size, x, y);
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
      offset += 4;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const file = resolve(OUT_DIR, `bridge-${size}.png`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, png(size));
  console.log(`- ${file}`);
}
