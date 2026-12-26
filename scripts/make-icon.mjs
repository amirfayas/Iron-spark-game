import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Minimal zero-dependency 256x256 PNG + ICO generator for Iron Spark dumbbell icon!
const SIZE = 256;
const rgba = Buffer.alloc(SIZE * SIZE * 4);

function setPx(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const idx = (y * SIZE + x) * 4;
  if (a === 255) {
    rgba[idx] = r;
    rgba[idx + 1] = g;
    rgba[idx + 2] = b;
    rgba[idx + 3] = 255;
  } else {
    const af = a / 255;
    rgba[idx] = Math.round(rgba[idx] * (1 - af) + r * af);
    rgba[idx + 1] = Math.round(rgba[idx + 1] * (1 - af) + g * af);
    rgba[idx + 2] = Math.round(rgba[idx + 2] * (1 - af) + b * af);
    rgba[idx + 3] = 255;
  }
}

function roundedRectDist(px, py, cx, cy, hw, hh, rad) {
  const dx = Math.abs(px - cx) - (hw - rad);
  const dy = Math.abs(py - cy) - (hh - rad);
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - rad;
}

function fillRoundedRect(cx, cy, hw, hh, rad, fill, stroke = [27, 31, 42], strokeW = 7) {
  const x0 = Math.max(0, Math.floor(cx - hw - strokeW - 2));
  const x1 = Math.min(SIZE - 1, Math.ceil(cx + hw + strokeW + 2));
  const y0 = Math.max(0, Math.floor(cy - hh - strokeW - 2));
  const y1 = Math.min(SIZE - 1, Math.ceil(cy + hh + strokeW + 2));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = roundedRectDist(x, y, cx, cy, hw, hh, rad);
      if (d <= 0) {
        if (d > -strokeW) setPx(x, y, stroke[0], stroke[1], stroke[2]);
        else setPx(x, y, fill[0], fill[1], fill[2]);
      }
    }
  }
}

// Cream background rounded tile with bold dark ink border
fillRoundedRect(128, 128, 120, 120, 44, [247, 184, 1], [27, 31, 42], 12);
// Inner warm sunburst circle
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const d = Math.hypot(x - 128, y - 128);
    if (d < 84 && d > 0) {
      setPx(x, y, 255, 253, 245, 70);
    }
  }
}
// Dumbbell bar
fillRoundedRect(128, 128, 66, 13, 6, [220, 228, 236], [27, 31, 42], 6);
// Outer red plates
fillRoundedRect(58, 128, 18, 56, 10, [242, 78, 62], [27, 31, 42], 7);
fillRoundedRect(198, 128, 18, 56, 10, [242, 78, 62], [27, 31, 42], 7);
// Inner blue plates
fillRoundedRect(84, 128, 14, 42, 8, [46, 134, 222], [27, 31, 42], 6);
fillRoundedRect(172, 128, 14, 42, 8, [46, 134, 222], [27, 31, 42], 6);

// Encode valid PNG
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ -1) >>> 0;
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

const rawRows = Buffer.alloc((SIZE * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y++) {
  const rowStart = y * (SIZE * 4 + 1);
  rawRows[rowStart] = 0; // filter none
  rgba.copy(rawRows, rowStart + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const idat = zlib.deflateSync(rawRows);
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', idat),
  pngChunk('IEND', Buffer.alloc(0)),
]);

// Wrap 256x256 PNG inside a valid Windows .ICO container
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0); // reserved
icoHeader.writeUInt16LE(1, 2); // type 1 = icon
icoHeader.writeUInt16LE(1, 4); // 1 image

const icoEntry = Buffer.alloc(16);
icoEntry[0] = 0; // 256px
icoEntry[1] = 0; // 256px
icoEntry[2] = 0;
icoEntry[3] = 0;
icoEntry.writeUInt16LE(1, 4); // color planes
icoEntry.writeUInt16LE(32, 6); // bpp
icoEntry.writeUInt32LE(png.length, 8);
icoEntry.writeUInt32LE(22, 12); // offset after header+entry

const ico = Buffer.concat([icoHeader, icoEntry, png]);

const outDir = path.join(process.cwd(), 'desktop');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.png'), png);
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico);
console.log(`Generated desktop/icon.png (${png.length} B) and desktop/icon.ico (${ico.length} B)`);
