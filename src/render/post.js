import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, NoiseEffect, ChromaticAberrationEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { quality } from "./quality.js";
import { LensPass, lensLook } from "./lens.js";
import { AirEffect } from "./air.js";

const TONES = { aces: ToneMappingMode.ACES_FILMIC, agx: ToneMappingMode.AGX, neutral: ToneMappingMode.NEUTRAL };

// Everything after the 3D picture: one pass for the lens, one merged pass for all the rest.
export function createPost(renderer, scene, camera, look, grade, { lens, air }) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: quality.now.smooth });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, mipmapBlur: true, intensity: look.bloom, luminanceThreshold: look.bloomFrom, luminanceSmoothing: 0.3, radius: 0.72, levels: 7 });
  { const size = bloom.setSize; bloom.setSize = function (w, h) { size.call(this, Math.ceil(w / 2), Math.ceil(h / 2)); }; } // the glow is soft anyway: half size, one step fewer, same width
  // Only things that make light themselves glow. They write 1 + their strength into the picture's alpha (see surface.js).
  const pick = bloom.luminanceMaterial, line = "mask=smoothstep(threshold,threshold+smoothing,l);";
  if (!pick.fragmentShader.includes(line)) throw new Error("postprocessing changed its luminance shader");
  pick.fragmentShader = pick.fragmentShader.replace(line, `${line} mask*=clamp(texel.a-1.0,0.0,1.0)*0.9+0.1;`);
  const split = new ChromaticAberrationEffect({ offset: new THREE.Vector2(), radialModulation: true, modulationOffset: 0.15 });
  const tone = new ToneMappingEffect({ mode: TONES[look.tone] });
  const vignette = new VignetteEffect({ offset: 0.28, darkness: look.vignette });
  const grain = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
  const lensPass = new LensPass(camera, lens), airEffect = new AirEffect(camera, air);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(lensPass);
  composer.addPass(new EffectPass(camera, split, airEffect, bloom, tone, grade.effect, vignette, grain));

  const p = new THREE.Vector3(), ahead = new THREE.Vector3();
  let focus = 0;
  return {
    composer, lens: lensPass, air: airEffect,
    setTone(name) { tone.mode = TONES[name]; },
    apply() {
      const q = quality.now;
      composer.multisampling = q.smooth;
      composer.outputBuffer.samples = 0; // only the 3D picture needs smooth edges
      lensPass.setTaps(q.lens);
      airEffect.setSteps(q.fog);
    },
    // Slides the focus towards the duck and returns how far off it is, so the view can breathe with it
    refocus(dt, at, t, fear, soft = 1) {
      camera.updateMatrixWorld();
      const want = Math.max(1, p.copy(at).sub(camera.position).dot(camera.getWorldDirection(ahead)));
      const cut = !focus || Math.abs(want - focus) > want * 0.45;
      if (cut) focus = want;
      lensPass.frame(dt, cut);
      focus = THREE.MathUtils.damp(focus, want, lens.pull, dt);
      lensLook.focus.value = focus * (1 + Math.sin(t * 0.7) * 0.012 * lens.breathe + Math.sin(t * 5.3) * 0.02 * fear * lens.breathe);
      lensLook.soft.value = lens.soft / 1000 * soft * lensPass.height;
      lensLook.dead.value = lens.sharp; lensLook.bite.value = lens.bite;
      airEffect.now.focus = focus;
      return THREE.MathUtils.clamp((focus - want) / want, -0.2, 0.2);
    },
    update(scare, fear, weak, hit = 0) {
      renderer.toneMappingExposure = look.exposure[look.tone] ?? 1;
      bloom.intensity = look.bloom;
      bloom.luminanceMaterial.threshold = look.bloomFrom;
      vignette.darkness = look.vignette + scare * 0.2 + weak * 0.08;
      grain.blendMode.opacity.value = look.grain + scare * 0.12 + weak * look.grainWeak;
      split.offset.setScalar(look.scaredSplit * scare + look.hitSplit * hit);
      grade.set(fear);
    },
  };
}
