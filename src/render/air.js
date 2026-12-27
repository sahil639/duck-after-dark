import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { maps } from "./skins.js";

// What hangs between the lens and the desk: low fog that only the duck lights up, distance that swallows things,
// and the smudges on the glass that show when Bright Mode shines into it. Numbers are in config.air.
export class AirEffect extends Effect {
  constructor(camera, look) {
    const U = (v) => new THREE.Uniform(v);
    super("AirEffect", `
      uniform sampler2D grime; uniform mat4 eye; uniform vec2 tilt, duckUv; uniform vec3 lampAt, lampColor, lampTint, coldAir;
      uniform float lampFar, t, fog, fogTop, fogLight, away, focusAt, flare, screen;
      void mainImage( const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor ) {
        vec3 c = inputColor.rgb, from = eye[ 3 ].xyz, ray = mat3( eye ) * vec3( ( uv * 2. - 1. ) * tilt, -1. );
        float end = - getViewZ( depth ), len = length( ray );
        // Far things lose colour, then light
        float gone = 1. - exp( - max( end - focusAt - 3., 0. ) * away );
        c = mix( c, vec3( dot( c, vec3( .3, .59, .11 ) ) ) * coldAir, gone * .6 ) * ( 1. - gone * .7 );
        // The fog is a thin layer on the desk. Walk through it in a few steps.
        if ( fog > 0. && ray.y < -.02 ) {
          float a = max( ( fogTop - from.y ) / ray.y, 0. ), b = min( end, ( -1. - from.y ) / ray.y );
          if ( b > a ) {
            float jump = ( b - a ) / float( FOG_STEPS ), turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), thick = 0.;
            vec3 lit = vec3( 0. );
            for ( int i = 0; i < FOG_STEPS; i ++ ) {
              vec3 p = from + ray * ( a + jump * ( float( i ) + turn ) );
              vec2 q = p.xz * .021 + vec2( t * .0035, t * -.0022 );
              float wisp = textureLod( grime, q + p.y * .012, 2. ).r * .6 + textureLod( grime, q.yx * 2.3 - vec2( t * .006, 0. ), 2. ).r * .4;
              float h = clamp( 1. - p.y / fogTop, 0., 1. ), d = distance( p, lampAt );
              float here = h * smoothstep( .36, .66, wisp ) * smoothstep( 27., 22., abs( p.x ) ) * smoothstep( 18., 13., abs( p.z ) ) * smoothstep( .9, 4., distance( p.xz, lampAt.xz ) ); // it keeps away from the warm duck
              float e = clamp( 1. - pow( d / max( lampFar, .01 ), 4. ), 0., 1. );
              lit += lampColor * here * e * e / ( d * d + 1.2 );
              thick += here;
            }
            jump *= len * fog;
            c = c * exp( - thick * jump ) + ( lit * fogLight + coldAir * thick * .0007 ) * jump;
          }
        }
        if ( flare > .001 ) {
          vec2 off = ( uv - duckUv ) * vec2( screen, 1. );
          vec4 g = texture2D( grime, uv * vec2( screen, 1. ) * .8 + .17 ), g2 = texture2D( grime, uv.yx * vec2( 1., screen ) * .37 );
          float dirt = g.b * g.b * .9 + g.g * .5 + g2.b * .5 + g.a * .3, near = exp( - dot( off, off ) * 5. );
          c += lampTint * flare * ( dirt * ( near * .9 + .07 ) + near * near * .06 );
        }
        outputColor = vec4( c, inputColor.a );
      }`, {
      attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.SRC, defines: new Map([["FOG_STEPS", "4"]]),
      uniforms: new Map(Object.entries({
        grime: U(null), eye: U(new THREE.Matrix4()), tilt: U(new THREE.Vector2()), duckUv: U(new THREE.Vector2()), lampAt: U(new THREE.Vector3()), lampColor: U(new THREE.Color()), lampTint: U(new THREE.Color()), coldAir: U(new THREE.Color(look.cold)),
        lampFar: U(1), t: U(0), fog: U(0), fogTop: U(1), fogLight: U(1), away: U(0), focusAt: U(25), flare: U(0), screen: U(1.78),
      })),
    });
    this.camera3d = camera;
    this.look = look;
    this.now = { t: 0, fog: 1, flare: 0, lamp: null, focus: 25 };
  }
  setSteps(n) { if (this.defines.get("FOG_STEPS") !== `${n}`) { this.defines.set("FOG_STEPS", `${n}`); this.setChanged(); } }
  update() {
    const c = this.camera3d, l = this.look, { t, fog, flare, lamp, focus } = this.now, u = (k) => this.uniforms.get(k), k = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    c.updateMatrixWorld();
    u("grime").value = maps.grime.value;
    u("eye").value.copy(c.matrixWorld);
    u("tilt").value.set(k * c.aspect, k);
    u("screen").value = c.aspect;
    u("t").value = t;
    u("fog").value = l.fog * fog; u("fogTop").value = l.top; u("fogLight").value = l.light; u("away").value = l.away; u("focusAt").value = focus;
    u("coldAir").value.set(l.cold);
    if (!lamp) return;
    u("lampAt").value.copy(lamp.position);
    u("lampColor").value.copy(lamp.color).multiplyScalar(Math.min(lamp.intensity, 420)); // a battery flash must not turn it into a wall
    u("lampTint").value.copy(lamp.color);
    u("lampFar").value = lamp.distance;
    const p = lamp.position.clone().project(c);
    u("duckUv").value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    u("flare").value = l.dirt * flare;
  }
}
