import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { maps } from "./skins.js";

// What hangs between the lens and the desk: low fog that only the duck lights up, distance that swallows things,
// and the smudges on the glass that show when Bright Mode shines into it. Numbers are in config.air.
// Walks through the thin layer of fog in a few steps, at half size: fog has no sharp edges. Keeps [light caught, thickness, how far away the surface behind it is]
const HAZE = ["grime", "eye", "tilt", "halfDesk", "lampAt", "lampFar", "t", "fog", "fogTop"];
const WALK = `
  uniform sampler2D grime; uniform highp sampler2D depthBuffer; uniform mat4 eye; uniform vec2 tilt, halfDesk, range; uniform vec3 lampAt; uniform float lampFar, t, fog, fogTop; varying vec2 vUv;
  void main() {
    vec3 from = eye[ 3 ].xyz, ray = mat3( eye ) * vec3( ( vUv * 2. - 1. ) * tilt, -1. );
    float end = range.x * range.y / ( range.y - textureLod( depthBuffer, vUv, 0. ).r * ( range.y - range.x ) ), lit = 0., thick = 0., jump = 0.;
    if ( ray.y < -.02 ) {
      float a = max( ( fogTop - from.y ) / ray.y, 0. ), b = min( end, ( -1. - from.y ) / ray.y );
      if ( b > a ) {
        jump = ( b - a ) / float( FOG_STEPS ); float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
        for ( int i = 0; i < FOG_STEPS; i ++ ) {
          vec3 p = from + ray * ( a + jump * ( float( i ) + turn ) );
          vec2 q = p.xz * .021 + vec2( t * .0035, t * -.0022 );
          float wisp = textureLod( grime, q + p.y * .012, 2. ).r * .6 + textureLod( grime, q.yx * 2.3 - vec2( t * .006, 0. ), 2. ).r * .4;
          float h = clamp( 1. - p.y / fogTop, 0., 1. ), d = distance( p, lampAt );
          float here = h * smoothstep( .36, .66, wisp ) * smoothstep( halfDesk.x + 3., halfDesk.x - 2., abs( p.x ) ) * smoothstep( halfDesk.y + 3., halfDesk.y - 2., abs( p.z ) ) * smoothstep( .9, 4., distance( p.xz, lampAt.xz ) ); // it keeps away from the warm duck
          float e = clamp( 1. - pow( d / max( lampFar, .01 ), 4. ), 0., 1. );
          lit += here * e * e / ( d * d + 1.2 );
          thick += here;
        }
        jump *= length( ray ) * fog;
      }
    }
    gl_FragColor = vec4( lit * jump, thick * jump, end, 1. );
  }`;

export class AirEffect extends Effect {
  constructor(camera, look) {
    const U = (v) => new THREE.Uniform(v);
    super("AirEffect", `
      uniform sampler2D grime; uniform highp sampler2D haze; uniform vec2 duckUv; uniform vec3 lampColor, lampTint, coldAir;
      uniform float fog, fogLight, away, focusAt, flare, screen;
      void mainImage( const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor ) {
        vec3 c = inputColor.rgb;
        float end = - getViewZ( depth );
        // Far things lose colour, then light
        float gone = 1. - exp( - max( end - focusAt - 3., 0. ) * away );
        c = mix( c, vec3( dot( c, vec3( .3, .59, .11 ) ) ) * coldAir, gone * .6 ) * ( 1. - gone * .7 );
        // The fog was worked out at half size (below). Take the 4 nearest spots, but only those that belong to the same surface
        if ( fog > 0. ) {
          vec2 q = uv * vec2( textureSize( haze, 0 ) ) - .5, w = fract( q ); ivec2 o = ivec2( floor( q ) ), top = textureSize( haze, 0 ) - 1; vec3 sum = vec3( 0. );
          for ( int i = 0; i < 4; i ++ ) { ivec2 k = ivec2( i & 1, i >> 1 ); vec4 h = texelFetch( haze, clamp( o + k, ivec2( 0 ), top ), 0 ); float near = ( ( k.x == 1 ? w.x : 1. - w.x ) * ( k.y == 1 ? w.y : 1. - w.y ) + .001 ) / ( .15 + abs( h.b - end ) ); sum += vec3( h.rg, 1. ) * near; }
          sum.rg /= sum.b;
          c = c * exp( - sum.g ) + lampColor * sum.r * fogLight + coldAir * sum.g * .0007;
        }
        if ( flare > .001 ) {
          vec2 off = ( uv - duckUv ) * vec2( screen, 1. );
          vec4 g = texture2D( grime, uv * vec2( screen, 1. ) * .8 + .17 ), g2 = texture2D( grime, uv.yx * vec2( 1., screen ) * .37 );
          float dirt = g.b * g.b * .9 + g.g * .5 + g2.b * .5 + g.a * .3, near = exp( - dot( off, off ) * 5. );
          c += lampTint * flare * ( dirt * ( near * .9 + .07 ) + near * near * .06 );
        }
        outputColor = vec4( c, inputColor.a );
      }`, {
      attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.SRC,
      uniforms: new Map(Object.entries({
        grime: U(null), haze: U(null), eye: U(new THREE.Matrix4()), tilt: U(new THREE.Vector2()), duckUv: U(new THREE.Vector2()), halfDesk: U(new THREE.Vector2(24, 15)), lampAt: U(new THREE.Vector3()), lampColor: U(new THREE.Color()), lampTint: U(new THREE.Color()), coldAir: U(new THREE.Color(look.cold)),
        lampFar: U(1), t: U(0), fog: U(0), fogTop: U(1), fogLight: U(1), away: U(0), focusAt: U(25), flare: U(0), screen: U(1.78),
      })),
    });
    this.camera3d = camera;
    this.haze = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.uniforms.get("haze").value = this.haze.texture;
    this.walk = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      name: "Fog", depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, defines: { FOG_STEPS: 4 },
      uniforms: { ...Object.fromEntries(HAZE.map((k) => [k, this.uniforms.get(k)])), depthBuffer: { value: null }, range: { value: new THREE.Vector2() } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1., 1. ); }",
      fragmentShader: WALK,
    }));
    this.walk.frustumCulled = false; this.stage = new THREE.Scene().add(this.walk); this.front = new THREE.Camera();
    this.look = look;
    this.now = { t: 0, fog: 1, flare: 0, lamp: null, focus: 25 };
  }
  setSteps(n) { const m = this.walk.material; if (m.defines.FOG_STEPS !== n) { m.defines.FOG_STEPS = n; m.needsUpdate = true; } }
  setDepthTexture(t) { this.walk.material.uniforms.depthBuffer.value = t; }
  setSize(w, h) { this.haze.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  update(renderer) {
    const c = this.camera3d, l = this.look, { t, fog, flare, lamp, focus } = this.now, u = (k) => this.uniforms.get(k), k = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    c.updateMatrixWorld();
    u("grime").value = maps.grime.value;
    u("eye").value.copy(c.matrixWorld);
    u("tilt").value.set(k * c.aspect, k);
    u("screen").value = c.aspect;
    u("t").value = t;
    if (this.now.desk) u("halfDesk").value.set(this.now.desk[0] / 2, this.now.desk[1] / 2);
    u("fog").value = l.fog * fog; u("fogTop").value = l.top; u("fogLight").value = l.light; u("away").value = l.away; u("focusAt").value = focus;
    u("coldAir").value.set(l.cold);
    if (lamp) this.shine(lamp, c, flare);
    if (l.fog * fog > 0) { const was = renderer.getRenderTarget(); this.walk.material.uniforms.range.value.set(c.near, c.far); renderer.setRenderTarget(this.haze); renderer.render(this.stage, this.front); renderer.setRenderTarget(was); }
  }
  shine(lamp, c, flare) {
    const l = this.look, u = (k) => this.uniforms.get(k);
    u("lampAt").value.copy(lamp.position);
    u("lampColor").value.copy(lamp.color).multiplyScalar(Math.min(lamp.intensity, 420)); // a battery flash must not turn it into a wall
    u("lampTint").value.copy(lamp.color);
    u("lampFar").value = lamp.distance;
    const p = lamp.position.clone().project(c);
    u("duckUv").value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    u("flare").value = l.dirt * flare;
  }
}
