const held = new Set();
const pressed = new Map();
const moveKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];

addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.("input:not([type=checkbox])")) return;
  if (e.target.matches?.("input") && moveKeys.includes(e.code)) return;
  if (e.target.closest?.("button, a") && (e.code === "Space" || e.code === "Enter")) return; // let buttons be buttons
  if (moveKeys.includes(e.code)) e.preventDefault();
  if (["F10", "F11"].includes(e.code) && pressed.has(e.code)) e.preventDefault(); // or the browser goes full screen
  if (!e.repeat) pressed.get(e.code)?.();
  held.add(e.code);
});
addEventListener("keyup", (e) => held.delete(e.code));
addEventListener("blur", () => held.clear());

const down = (...codes) => codes.some((c) => held.has(c));

export const onPress = (code, fn) => pressed.set(code, fn);
export const sprinting = () => down("ShiftLeft", "ShiftRight");
export const axis = () => ({
  x: down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
  y: down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"),
});
