import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, NoiseEffect, ChromaticAberrationEffect, SMAAEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";

export function createPost(renderer, scene, camera, look) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, mipmapBlur: true, intensity: look.bloom, luminanceThreshold: 0.6, luminanceSmoothing: 0.3, radius: 0.72 });
  const split = new ChromaticAberrationEffect({ offset: new THREE.Vector2(), radialModulation: true, modulationOffset: 0.15 });
  const vignette = new VignetteEffect({ offset: 0.28, darkness: look.vignette });
  const grain = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new SMAAEffect(), vignette, grain));
  composer.addPass(new EffectPass(camera, split));

  return {
    composer,
    update(scare) {
      bloom.intensity = look.bloom;
      vignette.darkness = look.vignette + scare * 0.2;
      grain.blendMode.opacity.value = look.grain + scare * 0.12;
      split.offset.setScalar(look.scaredSplit * scare);
    },
  };
}
