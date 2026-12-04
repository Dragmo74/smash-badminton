// Dessine les icônes de l'appli (le volant du logo, sur fond vert terrain) et les écrit en PNG et en SVG, sans dépendance.
// Usage : node outils/icones.js [dossier de sortie]      (par défaut : le dossier icons/ du projet)
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const out = path.resolve(process.argv[2] || path.join(__dirname, "..", "icons"));

const GREEN = [0x2B, 0x72, 0x55], YELLOW = [0xF2, 0xC2, 0x30], INK = [0x14, 0x20, 0x1A], WHITE = [0xFF, 0xFF, 0xFF];
const hex = c => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();

/* Le volant, dans le repère 32 × 32 du logo de l'en-tête (mêmes tracés que le SVG de la page) */
const SKIRT = [[8.5, 3.5], [23.5, 3.5], [19.5, 19], [12.5, 19]];
const RIBS = [[13.6, 3.8, 15, 18.8], [18.4, 3.8, 17, 18.8], [10.3, 9.5, 21.7, 9.5], [11.6, 14.5, 20.4, 14.5]];
const CORK = { x0: 12.2, x1: 19.8, y0: 19, y1: 21.6, cx: 16, r: 3.8 };
const W_OUT = 1.6, W_RIB = 1.1;          // épaisseurs de trait du logo
const CX = 16, CY = 14.45;               // centre du volant
const TILT = 30;                         // inclinaison en degrés : le bouchon part vers le bas à gauche
const SPAN = 28.6;                       // plus grande dimension du volant incliné, traits compris

function distSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - x0 - t * dx, py - y0 - t * dy);
}
function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distPoly(px, py, pts) {
  let d = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, distSeg(px, py, pts[j][0], pts[j][1], pts[i][0], pts[i][1]));
  return d;
}
function inCork(px, py) {
  const c = CORK;
  return (px >= c.x0 && px <= c.x1 && py >= c.y0 && py <= c.y1) || (py > c.y1 && Math.hypot(px - c.cx, py - c.y1) <= c.r);
}
function distCork(px, py) {
  const c = CORK;
  let d = Math.min(distSeg(px, py, c.x0, c.y0, c.x1, c.y0), distSeg(px, py, c.x0, c.y0, c.x0, c.y1), distSeg(px, py, c.x1, c.y0, c.x1, c.y1));
  if (py >= c.y1) d = Math.min(d, Math.abs(Math.hypot(px - c.cx, py - c.y1) - c.r));
  return d;
}
/* Couleur du volant en un point du repère du logo, ou null en dehors. Même ordre de peinture que le SVG. */
function markColor(u, v) {
  let col = null;
  if (inPoly(u, v, SKIRT)) col = YELLOW;
  if (distPoly(u, v, SKIRT) <= W_OUT / 2) col = INK;
  for (const r of RIBS) if (distSeg(u, v, r[0], r[1], r[2], r[3]) <= W_RIB / 2) col = INK;
  if (inCork(u, v)) col = WHITE;
  if (distCork(u, v) <= W_OUT / 2) col = INK;
  return col;
}

/* size : côté en pixels ; radius : rayon des coins (fraction du côté, 0 = carré plein) ; mark : place du volant (fraction du côté) */
function render(size, radius, mark) {
  const SS = 4, px = Buffer.alloc(size * size * 4);
  const k = mark * size / SPAN, rad = radius * size;
  const a = TILT * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const fx = x + (sx + 0.5) / SS, fy = y + (sy + 0.5) / SS;
          const qx = Math.max(rad - fx, fx - (size - rad), 0), qy = Math.max(rad - fy, fy - (size - rad), 0);
          if (qx * qx + qy * qy > rad * rad) continue;
          const dx = (fx - size / 2) / k, dy = (fy - size / 2) / k;
          const c = markColor(CX + dx * cos + dy * sin, CY - dx * sin + dy * cos) || GREEN;
          r += c[0]; g += c[1]; b += c[2]; n++;
        }
      }
      if (!n) continue;
      const i = (y * size + x) * 4;
      px[i] = Math.round(r / n); px[i + 1] = Math.round(g / n); px[i + 2] = Math.round(b / n); px[i + 3] = Math.round(255 * n / (SS * SS));
    }
  }
  return px;
}

let crcTable = null;
function crc32(buf) {
  if (typeof zlib.crc32 === "function") return zlib.crc32(buf) >>> 0;
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function png(size, rgba) {
  const row = size * 4 + 1, raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * row + 1, y * size * 4, (y + 1) * size * 4);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    len.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;               // 8 bits par canal, RVB + alpha
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

function svg(size, radius, mark) {
  const k = mark * size / SPAN, f = n => Number(n.toFixed(3));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${f(radius * size)}" fill="${hex(GREEN)}"/>
  <g transform="translate(${size / 2} ${size / 2}) rotate(${TILT}) scale(${f(k)}) translate(${-CX} ${-CY})" stroke="${hex(INK)}" stroke-linejoin="round" stroke-linecap="round">
    <path d="M8.5 3.5h15l-4 15.5h-7z" fill="${hex(YELLOW)}" stroke-width="${W_OUT}"/>
    <path d="M13.6 3.8l1.4 15M18.4 3.8L17 18.8M10.3 9.5h11.4M11.6 14.5h8.8" fill="none" stroke-width="${W_RIB}"/>
    <path d="M12.2 19h7.6v2.6a3.8 3.8 0 0 1-7.6 0z" fill="${hex(WHITE)}" stroke-width="${W_OUT}"/>
  </g>
</svg>
`;
}

fs.mkdirSync(out, { recursive: true });
const files = [
  ["icon-192.png", 192, 0.22, 0.64],            // coins arrondis, pour les navigateurs
  ["icon-512.png", 512, 0.22, 0.64],
  ["icon-maskable-512.png", 512, 0, 0.54],      // plein cadre : Android découpe lui-même la forme
  ["apple-touch-icon.png", 180, 0, 0.62]        // plein cadre : iOS arrondit lui-même les coins
];
files.forEach(([name, size, radius, mark]) => {
  const data = png(size, render(size, radius, mark));
  fs.writeFileSync(path.join(out, name), data);
  console.log(`${name} : ${size} × ${size}, ${data.length} octets`);
});
fs.writeFileSync(path.join(out, "icon.svg"), svg(512, 0.22, 0.64));
console.log("icon.svg");
