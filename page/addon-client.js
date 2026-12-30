// Dashboard panel: pick a character, tap its cell, and footprints mark the cells
// it can reach. Also aims Watson's lantern, toggles manholes, gaslights and police
// cordons, and runs the calls for witnesses.

import {
  BOARD_SIZE,
  CELLS,
  CHARACTERS,
  DIRECTIONS,
  EXITS,
  GASLIGHTS,
  getCharacter,
  getLanternCells,
  getWitnessReport,
  MANHOLES,
  restoreState,
  RING_MODES,
} from "./rules.js";
import { registerScene } from "./scene.js";
import { getStrings } from "./strings.js";

const IMAGE_ROUTE = "api/board-image";
const RATIO_TOLERANCE = 0.02;

export async function mount(sdk) {
  await sdk.loadStylesheet("addon-style.css");
  const t = getStrings(navigator.language);
  const { ui } = sdk;
  let state = null;
  let customImage = false;

  const root = document.createElement("div");
  root.className = "ttb-addon-mr-jack";
  const { card, body: play } = ui.createCard({ title: "Mr. Jack" });
  const { drawer: tiles, body: tilesBody } = ui.createDrawer({ title: t.tiles, open: true });
  const { drawer: options, body: optionsBody } = ui.createDrawer({ title: t.options });
  const error = ui.createStatus();
  error.classList.add("is-error");
  root.append(error, card, tiles, options);
  sdk.dashboardHost.append(root);

  async function send(action, payload) {
    const answer = await sdk.invokeAction(action, payload).catch(err => ({ ok: false, error: err.message }));
    error.textContent = answer.ok ? "" : t.error({ message: answer.error });
  }

  // Selecting the selected character again deselects it, which hides its moves.
  function toggleSelection(id) {
    send("select", { character: state.selected === id ? null : id });
  }

  function group(title, buttons, className = "") {
    const heading = document.createElement("h4");
    heading.textContent = title;
    const row = document.createElement("div");
    row.className = `mr-jack-group ${className}`;
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", title);
    row.append(...buttons);
    return [heading, row];
  }

  const namesOf = ids => ids.map(id => getCharacter(id).name).join(", ") || t.none;

  function describeSelection() {
    const selected = getCharacter(state.selected);
    if (!selected) return t.pick;
    return t.selected({ name: selected.name, cell: state.positions[selected.id], range: selected.range });
  }

  function describeLantern() {
    const cells = getLanternCells(state);
    if (!cells.length) return t.lanternBlocked;
    const lit = CHARACTERS.filter(({ id }) => cells.includes(state.positions[id])).map(({ id }) => id);
    return t.lanternLit({ cells: cells.join(", "), names: namesOf(lit) });
  }

  function witnessControls() {
    const { calling, innocents, innocentsBefore } = state;
    const lines = [];
    const buttons = [ui.createToggleButton(t.call, { pressed: calling, onClick: () => send("toggle-call") })];
    if (calling) {
      const report = getWitnessReport(state);
      const list = seen => namesOf(report.filter(item => item.seen === seen).map(({ id }) => id));
      lines.push(t.seenList({ names: list(true) }), t.unseenList({ names: list(false) }));
      if (!innocentsBefore) {
        buttons.push(
          ui.createButton(t.seen, { onClick: () => send("testify", { seen: true }) }),
          ui.createButton(t.unseen, { onClick: () => send("testify", { seen: false }) }),
        );
      }
    }
    if (innocentsBefore) buttons.push(ui.createButton(t.undo, { onClick: () => send("undo-testimony") }));
    if (innocents.length) lines.push(t.innocentList({ names: namesOf(innocents) }));
    return [...group(t.witnesses, buttons), ...lines.map(ui.createStatus)];
  }

  function renderPlay() {
    play.replaceChildren(
      ...group(t.character, CHARACTERS.map(({ id, name, color }) => ui.createToggleButton(
        `${name} · ${state.positions[id]}${state.innocents.includes(id) ? " ✓" : ""}`,
        { pressed: state.selected === id, color, onClick: () => toggleSelection(id) },
      )), "mr-jack-characters"),
      ui.createStatus(describeSelection()),
      ...group(t.lantern, DIRECTIONS.map(({ id, arrow }) => ui.createToggleButton(arrow, {
        pressed: state.lantern === id,
        color: getCharacter("watson").color,
        ariaLabel: t.places[id],
        title: t.places[id],
        onClick: () => send("aim-lantern", { direction: id }),
      })), "mr-jack-lantern"),
      ui.createStatus(describeLantern()),
      ...witnessControls(),
    );
  }

  function renderTiles() {
    const warnings = [];
    if (state.coveredManholes.length !== 2) warnings.push(t.manholeWarning({ count: state.coveredManholes.length }));
    if (state.cordons.length !== 2) warnings.push(t.cordonWarning({ count: state.cordons.length }));
    tilesBody.replaceChildren(
      ...warnings.map(ui.createStatus),
      ...group(t.manholes, MANHOLES.map(cell => ui.createToggleButton(cell, {
        pressed: state.coveredManholes.includes(cell),
        onClick: () => send("toggle-manhole", { cell }),
      }))),
      ...group(t.gaslights, GASLIGHTS.map(cell => ui.createToggleButton(cell, {
        pressed: state.litGaslights.includes(cell),
        color: "#facc15",
        onClick: () => send("toggle-gaslight", { cell }),
      }))),
      ...group(t.cordons, EXITS.map(({ id }) => ui.createToggleButton(t.places[id], {
        pressed: state.cordons.includes(id),
        color: "#3b82f6",
        onClick: () => send("toggle-cordon", { exit: id }),
      }))),
    );
  }

  function renderOptions() {
    const { rings, links, innocents } = state.settings;
    const set = (setting, value) => () => send("configure", { setting, value });
    const imageControls = [];
    if (sdk.isLocalClient()) {
      imageControls.push(ui.createFileUploadButton(t.upload, { accept: "image/jpeg,image/png,image/webp", onFile: uploadImage }).wrap);
      if (customImage) imageControls.push(ui.createButton(t.removeImage, { onClick: () => changeImage({ method: "DELETE" }) }));
    }
    optionsBody.replaceChildren(
      ...group(t.ringsTitle, [
        ...RING_MODES.map(mode => ui.createToggleButton(t.rings[mode], { pressed: rings === mode, onClick: set("rings", mode) })),
        ui.createToggleButton(t.links, { pressed: links, onClick: set("links", !links) }),
        ui.createToggleButton(t.innocents, { pressed: innocents, onClick: set("innocents", !innocents) }),
      ]),
      ...group(t.board, imageControls),
      ui.createStatus(sdk.isLocalClient() ? t.imageHint : t.imageLocalOnly),
      ...group(t.game, [ui.createButton(t.reset, {
        onClick: () => { if (window.confirm(t.confirmReset)) send("setup"); },
      })]),
    );
  }

  function render() {
    // Rebuilding the buttons must not take the keyboard focus away.
    const focused = root.contains(document.activeElement) ? document.activeElement.textContent : null;
    renderPlay();
    renderTiles();
    renderOptions();
    if (focused) [...root.querySelectorAll("button")].find(el => el.textContent === focused)?.focus({ preventScroll: true });
  }

  async function changeImage(request) {
    try {
      const res = await sdk.apiFetch(IMAGE_ROUTE, request);
      if (!res.ok) throw new Error((await res.json()).error);
      // `sdk.surface.refresh` ends on the same image address, for which Firefox keeps
      // showing the previous picture. A reload is safe: the server holds the game.
      window.location.reload();
    } catch (err) {
      error.textContent = t.error({ message: err.message });
    }
  }

  async function uploadImage(file) {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) {
      error.textContent = t.imageUnreadable;
      return;
    }
    const { width, height } = bitmap;
    bitmap.close();
    // Cells are placed relative to the image, so another crop would shift them.
    if (Math.abs((width / height) / (BOARD_SIZE.width / BOARD_SIZE.height) - 1) > RATIO_TOLERANCE) {
      error.textContent = t.imageRatio({ width, height });
      return;
    }
    await changeImage({ method: "POST", body: file });
  }

  sdk.surface.onTap(({ roomId: cell }) => {
    if (!state || !CELLS.has(cell)) return;
    const occupant = CHARACTERS.find(({ id }) => state.positions[id] === cell)?.id;
    if (GASLIGHTS.includes(cell)) send("toggle-gaslight", { cell });
    else if (occupant) toggleSelection(occupant);
    else if (state.selected && CELLS.get(cell).passable) send("place", { character: state.selected, cell });
  });

  // TableTop Beamer plays its own room animation when a cell is clicked (SDK 1.1.0).
  // `onTap` listens to pointer events, so holding back the click leaves it alone.
  const stage = document.getElementById("stage");
  const holdRoomClick = event => {
    if (event.target.closest?.("[data-room-id]")) event.stopPropagation();
  };
  stage?.addEventListener("click", holdRoomClick, true);
  sdk.onCleanup(() => stage?.removeEventListener("click", holdRoomClick, true));

  registerScene(sdk);
  sdk.state.onChange((_, boardState) => {
    const next = restoreState(boardState.mrJack);
    if (state && JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    render();
  });

  const image = await sdk.apiFetch(IMAGE_ROUTE, { method: "HEAD" }).catch(() => null);
  customImage = image?.headers.get("X-Custom-Image") === "1";
  if (state) renderOptions();
}
