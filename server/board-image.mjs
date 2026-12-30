// The board picture: a schematic drawn from the rules, or the user's own image.
// The printed artwork is copyrighted, so it is not part of this add-on.

import { BOARD_SIZE, CELLS, EXITS } from "../page/rules.js";

const FILLS = { street: "#3f5a80", manhole: "#3f5a80", gaslight: "#24344f", building: "#121a2b" };

export function detectImageType(buffer) {
  if (buffer.length < 12) return null;
  if (buffer.readUIntBE(0, 3) === 0xffd8ff) return "image/jpeg";
  if (buffer.readUInt32BE(0) === 0x89504e47) return "image/png";
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

function drawCell({ id, type, center, polygon }) {
  const scale = ([x, y]) => [x * BOARD_SIZE.width, y * BOARD_SIZE.height].map(value => value.toFixed(1));
  const [x, y] = scale(center);
  const parts = [`<polygon points="${polygon.map(point => scale(point).join()).join(" ")}" fill="${FILLS[type]}"/>`];
  const symbols = {
    building: '<path d="M-42 34V-8L0-40L42-8V34Z" fill="#26324a" stroke="#51617f" stroke-width="4"/>'
      + '<path d="M-22 2h14v16h-14zM8 2h14v16h-14z" fill="#e8c56a" stroke="none"/>',
    gaslight: '<path d="M0 44V-8" stroke="#8fa3c4" stroke-width="7"/><circle cy="-20" r="17" fill="#e8c56a" stroke="#8fa3c4" stroke-width="5"/>',
    manhole: '<circle r="37" fill="#1a2436" stroke="#a9bbd6" stroke-width="6"/>'
      + '<path d="M-22-14h44M-27 0h54M-22 14h44" stroke="#a9bbd6" stroke-width="5"/>',
  };
  if (symbols[type]) parts.push(`<g transform="translate(${x} ${y})">${symbols[type]}</g>`);
  if (type !== "building") parts.push(`<text x="${x}" y="${Number(y) + 68}">${id}</text>`);
  return parts.join("");
}

function drawExit({ ends: [[x1, y1], [x2, y2]] }) {
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#8fa3c4" stroke-width="8" stroke-dasharray="14 12"/>`;
}

export function drawSchematicBoard() {
  const { width, height } = BOARD_SIZE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="#0b1120"/>`
    + `<rect y="${height - 14}" width="${width}" height="14" fill="#f3e27a"/>`
    + `<g stroke="#a9bbd6" stroke-width="4" stroke-linejoin="round" font-family="sans-serif" font-size="20" text-anchor="middle">`
    + `<style>text{fill:#c9d6ea;stroke:none}</style>`
    + [...CELLS.values()].map(drawCell).join("")
    + EXITS.map(drawExit).join("")
    + "</g></svg>";
}
