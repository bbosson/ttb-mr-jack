import { registerScene } from "./scene.js";

export async function mount(sdk) {
  registerScene(sdk);
  await sdk.state.refresh();
}
