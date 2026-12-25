// Phones and tablets get a note instead of a game they can't control. Nothing heavy is loaded there.
const hasKeyboard = matchMedia("(any-hover: hover) and (any-pointer: fine)").matches;
const loading = document.querySelector(".loading");
if (!hasKeyboard) {
  loading.querySelector("p").textContent = "Best played on desktop. Come back with a keyboard.";
  loading.querySelector("a").hidden = false;
} else {
  import("./main.js").then(() => loading.remove()).catch((e) => {
    console.error(e);
    loading.querySelector("p").textContent = "The desk did not wake up. Your browser may not support 3D graphics.";
    loading.querySelector("a").hidden = false;
  });
}
