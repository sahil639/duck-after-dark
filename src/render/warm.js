// The first time the graphics card sees a thing it needs a moment for it, and the game hitches. So every thing is shown to it once
// while you read the title screen: a few per frame, for one frame, even when it is out of view.
export function createWarmUp(scene, { each = 10 } = {}) {
  let queue = [], shown = [];
  return {
    get left() { return queue.length; },
    // hidden = roots whose hidden parts will show up later
    start(hidden = []) {
      queue = [];
      const later = new Set(); for (const h of hidden) h.traverse((o) => later.add(o));
      scene.traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isPoints) return; let on = true; for (let p = o; p; p = p.parent) if (!p.visible) on = false; if (on || later.has(o)) queue.push(o); });
    },
    before() { for (const o of queue.splice(0, each)) { shown.push([o, "frustumCulled", o.frustumCulled]); o.frustumCulled = false; for (let p = o; p; p = p.parent) if (!p.visible) { shown.push([p, "visible", false]); p.visible = true; } } },
    after() { while (shown.length) { const [o, k, was] = shown.pop(); o[k] = was; } },
  };
}
