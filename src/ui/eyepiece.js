import "./eyepiece.css";

// What it sees when it looks at you: the round picture of a microscope, with a cross, a scale and a label. Used by one scare (game/scares.js)
const ticks = Array.from({ length: 41 }, (_, i) => { const x = 300 + i * 10, h = i % 10 ? (i % 5 ? 5 : 8) : 13; return `M${x} ${500 - h}V${500 + h}M${500 - h} ${x}H${500 + h}`; }).join("");
export function createEyepiece() {
  const root = document.createElement("div"); root.className = "eyepiece"; root.hidden = true; root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="hole"></div><svg viewBox="0 0 1000 1000"><path d="M60 500H940M500 60V940${ticks}"/><circle cx="500" cy="500" r="120"/></svg><p class="tag"><b></b><span></span></p><p class="zoom"></p>`;
  document.body.append(root); const q = (s) => root.querySelector(s);
  return {
    show(kind, n) { q("b").textContent = `SPECIMEN ${String(n).padStart(2, "0")}`; q("span").textContent = `${kind}, still moving`; q(".zoom").textContent = "x 40"; root.classList.remove("eye"); root.hidden = false; root.style.animation = "none"; void root.offsetWidth; root.style.animation = ""; },
    eye() { root.classList.add("eye"); q(".zoom").textContent = "x 1000"; }, // now something looks back
    hide() { root.hidden = true; },
  };
}
