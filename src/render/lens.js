import * as THREE from "three";
import { Pass } from "postprocessing";

// The camera lens, in one pass: what is not in focus goes soft, and fast moves leave a small streak.
// Focus always sits on the duck. Numbers are in config.lens.
export const lensLook = { focus: { value: 25 }, soft: { value: 6 }, dead: { value: 0.05 }, bite: { value: 3 } }; // shared with the dust
export const SOFTNESS = `uniform float focus, soft, dead, bite;
  float blurAt( float z ) { float r = ( z - focus ) / max( z, .1 ); return sign( r ) * clamp( ( abs( r ) - dead ) * bite, 0., 1. ) * soft; }`; // in pixels, below 0 = in front

export class LensPass extends Pass {
  constructor(camera, look) {
    super("LensPass");
    this.needsDepthTexture = true;
    this.camera3d = camera;
    this.look = look;
    this.height = 1080;
    this.was = new THREE.Matrix4();
    this.is = new THREE.Matrix4();
    this.movers = [0, 1].map(() => ({ at: new THREE.Vector4(0, 0, 0, 0), last: new THREE.Vector3(), step: new THREE.Vector3() }));
    this.streak = 0;
    this.fullscreenMaterial = new THREE.ShaderMaterial({
      name: "Lens", depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, defines: { TAPS: 16 },
      uniforms: {
        ...lensLook, inputBuffer: { value: null }, depthBuffer: { value: null }, texel: { value: new THREE.Vector2() }, range: { value: new THREE.Vector2() }, tilt: { value: new THREE.Vector2() },
        eye: { value: new THREE.Matrix4() }, was: { value: this.was }, streak: { value: 0 },
        moverAt: { value: this.movers.map((m) => m.at) }, moverStep: { value: this.movers.map((m) => m.step) },
      },
      vertexShader: `varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 1., 1. ); }`,
      fragmentShader: `uniform sampler2D inputBuffer; uniform highp sampler2D depthBuffer; uniform vec2 texel, range, tilt; uniform mat4 eye, was; uniform float streak;
        uniform vec4 moverAt[ 2 ]; uniform vec3 moverStep[ 2 ]; varying vec2 vUv; ${SOFTNESS}
        float far( vec2 uv ) { float d = textureLod( depthBuffer, uv, 0. ).r; return range.x * range.y / ( range.y - d * ( range.y - range.x ) ); }
        void main() {
          vec4 here = texture2D( inputBuffer, vUv );
          float z = far( vUv ), own = abs( blurAt( z ) );
          vec2 v = vec2( 0. );
          if ( streak > .001 ) { // where was this spot a moment ago?
            vec3 P = ( eye * vec4( vec3( ( vUv * 2. - 1. ) * tilt, -1. ) * z, 1. ) ).xyz;
            for ( int i = 0; i < 2; i ++ ) if ( distance( P, moverAt[ i ].xyz ) < moverAt[ i ].w ) { P -= moverStep[ i ]; break; }
            vec4 old = was * vec4( P, 1. );
            v = ( vUv - old.xy / old.w * .5 - .5 ) * streak;
            v *= min( 1., .022 / max( length( v ), 1e-5 ) );
          }
          // Something blurry in front spills over its own edge
          float spill = 0.;
          for ( int i = 0; i < 4; i ++ ) spill = max( spill, - blurAt( far( vUv + vec2( i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1. ) * soft * .6 * texel ) ) );
          float r = max( own, spill );
          if ( r < .6 && length( v / texel ) < .8 ) { gl_FragColor = here; return; }
          float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
          vec4 sum = here * .5; float all = .5;
          for ( int i = 0; i < TAPS; i ++ ) {
            float k = ( float( i ) + .5 ) / float( TAPS ), a = float( i ) * 2.3999632 + turn * 6.2831853, d = sqrt( k ) * r;
            vec2 uv = vUv + vec2( cos( a ), sin( a ) ) * d * texel + v * ( fract( float( i ) * .618034 + turn ) - .5 );
            float sz = far( uv ), sb = blurAt( sz ), reach = sz > z ? min( abs( sb ), own ) : abs( sb ); // sharp things never smear, and the back never leaks over the front
            float w = clamp( reach - d + 1.2, 0., 1. );
            sum += min( texture2D( inputBuffer, uv ), vec4( 8. ) ) * w; all += w;
          }
          gl_FragColor = sum / all;
        }`,
    });
  }
  setDepthTexture(t) { this.fullscreenMaterial.uniforms.depthBuffer.value = t; }
  setSize(w, h) { this.height = h; this.fullscreenMaterial.uniforms.texel.value.set(1 / w, 1 / h); }
  setTaps(n) { this.enabled = n > 0; if (n && this.fullscreenMaterial.defines.TAPS !== n) { this.fullscreenMaterial.defines.TAPS = n; this.fullscreenMaterial.needsUpdate = true; } }
  // Tells the lens how things moved, so they do not smear when the camera follows them
  move(i, x, y, z, size) { const m = this.movers[i]; m.step.set(x, y, z).sub(m.last); m.last.set(x, y, z); m.at.set(x, y, z, size); }
  // Once per frame, when the camera stands where it will take the picture
  frame(dt, cut) { const c = this.camera3d; this.dt = dt; this.was.copy(this.is); this.is.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (cut) this.was.copy(this.is); }
  render(renderer, input, output, dt) {
    const u = this.fullscreenMaterial.uniforms, c = this.camera3d, k = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    c.updateMatrixWorld();
    u.inputBuffer.value = input.texture;
    u.range.value.set(c.near, c.far);
    u.tilt.value.set(k * c.aspect, k);
    u.eye.value.copy(c.matrixWorld);
    u.streak.value = this.streak * this.look.streak * Math.min(1, 1 / 60 / Math.max(this.dt ?? dt, 0.001));
    renderer.setRenderTarget(this.renderToScreen ? null : output);
    renderer.render(this.scene, this.camera);
  }
}
