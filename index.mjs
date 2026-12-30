// Mr. Jack (London, revised edition) companion for TableTop Beamer 2.4 or later.

import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createStaticAssetHandler,
  defineAddon,
  isLocalRequest,
  readRawBody,
  sendJson,
} from "../../src/server/addon-sdk.mjs";
import { BOARD_SIZE, CELLS, restoreState } from "./page/rules.js";
import { applyMrJackAction } from "./server/actions.mjs";
import { detectImageType, drawSchematicBoard } from "./server/board-image.mjs";

const BASE = "/extensions/mr-jack/";
const IMAGE_ROUTE = `${BASE}api/board-image`;
const IMAGE_FILE = "board-image";
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const servePage = createStaticAssetHandler({
  baseUrl: BASE,
  rootDir: path.join(path.dirname(fileURLToPath(import.meta.url)), "page"),
});

async function handleBoardImage(req, res, { storage }) {
  if (req.method === "GET" || req.method === "HEAD") {
    const custom = await storage.readFile(IMAGE_FILE);
    const body = custom ?? Buffer.from(drawSchematicBoard());
    res.writeHead(200, {
      "Content-Type": custom ? detectImageType(custom) : "image/svg+xml",
      "Content-Length": body.length,
      "Cache-Control": "no-store",
      "X-Custom-Image": custom ? "1" : "0",
    });
    res.end(req.method === "HEAD" ? undefined : body);
    return;
  }
  if (!isLocalRequest(req)) {
    req.resume();
    sendJson(res, 403, { error: "Change the board image from the computer running TableTop Beamer." });
    return;
  }
  if (req.method === "DELETE") {
    await storage.deleteFile(IMAGE_FILE);
    sendJson(res, 200, { ok: true });
    return;
  }
  if (req.method !== "POST") {
    req.resume();
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  try {
    const image = await readRawBody(req, { maxBytes: MAX_IMAGE_BYTES });
    if (!detectImageType(image)) {
      sendJson(res, 415, { error: "Use a JPEG, PNG or WebP image." });
      return;
    }
    await storage.writeFile(IMAGE_FILE, image);
    sendJson(res, 200, { ok: true });
  } catch (err) {
    sendJson(res, err.statusCode ?? 500, { error: err.message });
  }
}

export default defineAddon({
  id: "mr-jack",
  name: "Mr. Jack",
  version: "1.0.1",
  category: "boardgame",
  description: "Moves, sewers, lighting, witnesses and escapes for Mr. Jack (London, revised edition).",
  board: {
    id: "mr-jack",
    name: "Mr. Jack",
    subtitle: "London, revised edition",
    imageSrc: IMAGE_ROUTE,
    imageWidth: BOARD_SIZE.width,
    imageHeight: BOARD_SIZE.height,
    rooms: [...CELLS.values()]
      .filter(cell => cell.type !== "building")
      .map(({ id, polygon }) => ({ id, name: id, polygon })),
    hideRoomLabels: true,
    calibrationMode: "board",
    hasCustomStage: false,
  },
  dashboardModule: `${BASE}addon-client.js`,
  outputModule: `${BASE}output.js`,
  actions: [
    "setup", "select", "place", "aim-lantern", "toggle-manhole", "toggle-gaslight", "toggle-cordon",
    "toggle-call", "testify", "undo-testimony", "configure",
  ],
  async handleAction(action, payload, ctx) {
    const state = applyMrJackAction(restoreState(ctx.getBoardState()?.mrJack), action, payload);
    ctx.patchBoardState({ mrJack: state });
    return state;
  },
  async handleRequest(req, res, hostApi) {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname === IMAGE_ROUTE) await handleBoardImage(req, res, hostApi);
    else await servePage(req, res);
  },
});
