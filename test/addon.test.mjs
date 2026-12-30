import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { CELLS, DIRECTIONS, EXITS, RING_MODES } from "../page/rules.js";
import { getStrings, LANGUAGES } from "../page/strings.js";
import { detectImageType, drawSchematicBoard } from "../server/board-image.mjs";

test("the schematic board shows every cell and can be served as an image", () => {
  const svg = drawSchematicBoard();
  assert.equal(svg.match(/<polygon /g).length, CELLS.size);
  assert.match(svg, /^<svg [^>]*width="1802" height="1516"/);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test("only JPEG, PNG and WebP images are recognized", () => {
  assert.equal(detectImageType(Buffer.from("ffd8ffe000104a464946000101", "hex")), "image/jpeg");
  assert.equal(detectImageType(Buffer.from("89504e470d0a1a0a0000000d", "hex")), "image/png");
  assert.equal(detectImageType(Buffer.from("RIFF1234WEBPVP8 ")), "image/webp");
  assert.equal(detectImageType(Buffer.from("<svg xmlns='x'></svg>")), null);
  assert.equal(detectImageType(Buffer.alloc(0)), null);
});

test("both languages have the same texts, for every place and ring mode", () => {
  const { en, fr } = LANGUAGES;
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  for (const strings of [en, fr]) {
    for (const { id } of [...DIRECTIONS, ...EXITS]) assert.ok(strings.places[id], id);
    for (const mode of RING_MODES) assert.ok(strings.rings[mode], mode);
  }
  assert.equal(getStrings("fr-FR"), fr);
  assert.equal(getStrings("de"), en);
});

test("the add-on and the package declare the same version", async () => {
  const read = file => readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const { version } = JSON.parse(await read("package.json"));
  assert.ok((await read("index.mjs")).includes(`version: "${version}"`));
});
