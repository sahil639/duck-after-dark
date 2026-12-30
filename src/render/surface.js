import * as THREE from "three";
import { config } from "../config.js";
import { quality } from "./quality.js";
import { maps, uniformsFor } from "./skins.js";

// Changes to three's own shaders, shared by every material on the desk:
// 1. the duck is a small round lamp, not a dot, so light does not blow out right next to it
// 2. soft shadows that are sharp where an object touches the desk and blurry far away (PCSS)
// 3. things that move pick up the baked moonlight of the spot they are standing in
// 4. photo textures with worn edges, dust, fingerprints and scratches (the numbers are in config.materials)
const C = THREE.ShaderChunk;
const swap = (chunk, from, to) => { if (!C[chunk].includes(from)) throw new Error(`three changed its ${chunk} shader`); C[chunk] = C[chunk].replace(from, to); };

// A lamp that is off or too far away adds nothing, so its shine is not worked out (the biggest saving there is: most of the bench is out of reach)
C.lights_fragment_begin = C.lights_fragment_begin.replaceAll("RE_Direct( directLight,", "if ( directLight.visible ) RE_Direct( directLight,");
swap("lights_pars_begin", "pow( lightDistance, decayExponent )", "pow( lightDistance * lightDistance + 1.2, decayExponent * 0.5 )");

const helpers = `
  #ifndef SOFT_TAPS
    #define SOFT_TAPS 6
    #define BLOCKER_TAPS 0
  #endif
  float grainAngle() { return fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853; }
  vec2 spiral( int i, int n, float a ) { float r = sqrt( ( float( i ) + 0.5 ) / float( n ) ), t = float( i ) * 2.3999632 + a; return vec2( cos( t ), sin( t ) ) * r; }
`;
const flat = `
  #else // SHADOWMAP_TYPE_BASIC
    ${helpers}
    float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      shadowCoord.xyz /= shadowCoord.w;
      shadowCoord.z += shadowBias;
      if ( any( lessThan( shadowCoord.xyz, vec3( 0. ) ) ) || any( greaterThan( shadowCoord.xyz, vec3( 1. ) ) ) ) return 1.0;
      float a = grainAngle(), lit = 0.;
      for ( int i = 0; i < SOFT_TAPS; i ++ ) lit += step( shadowCoord.z, textureLod( shadowMap, shadowCoord.xy + spiral( i, SOFT_TAPS, a ) * shadowRadius / shadowMapSize, 0. ).r );
      return mix( 1.0, lit / float( SOFT_TAPS ), shadowIntensity );
    }
  #endif
  #if NUM_SUN_LIGHT_SHADOWS > 0`;
const round = `
  #elif defined( SHADOWMAP_TYPE_BASIC )
    // How far the nearest thing is in this direction
    float reachOf( samplerCube map, vec3 dir, float n, float f ) {
      vec3 a = abs( dir );
      return n * f / ( f - textureLod( map, dir, 0. ).r * ( f - n ) ) * length( dir ) / max( max( a.x, a.y ), a.z );
    }
    // Where this surface itself would be in that direction, so it never shadows itself
    float selfAt( vec3 dir, vec3 N, float w, float d ) { float k = dot( normalize( dir ), N ); return abs( k ) < 1e-3 ? d : clamp( w / k, d * 0.7, d * 1.6 ); }
    // Neighbouring pixels (2 x 2) share their answers, which is four times the samples for free
    float share( float v ) { vec2 side = mod( floor( gl_FragCoord.xy ), 2. ) - .5; v -= dFdx( v ) * side.x; return v - dFdy( v ) * side.y; }
    float lampReach( samplerCube shadowMap, vec2 shadowMapSize, float shadowRadius, vec4 shadowCoord, float n, float f ) {
      vec3 P = shadowCoord.xyz;
      vec3 N = normalize( cross( dFdx( P ), dFdy( P ) ) + 1e-9 );
      float d = length( P );
      if ( d > f || d < n ) return 1.0;
      float w = dot( P, N );
      if ( w > 0.15 * d ) return 1.0; // faces away from the lamp, so it is dark anyway
      float a = grainAngle(), slack = 0.025 + d * 0.008;
      vec3 dir = P / d, T = normalize( cross( dir, abs( dir.y ) > 0.9 ? vec3( 1., 0., 0. ) : vec3( 0., 1., 0. ) ) ), B = cross( dir, T );
      float wide = shadowRadius * 0.12;
      #if BLOCKER_TAPS > 0
        float search = min( shadowRadius * ( d - 1. ) / d, 0.13 ), sum = 0., hits = 0.;
        search = max( search, 0.02 );
        for ( int i = 0; i < BLOCKER_TAPS; i ++ ) {
          vec2 o = spiral( i, BLOCKER_TAPS, a ) * search;
          vec3 q = dir + T * o.x + B * o.y;
          float r = reachOf( shadowMap, q, n, f );
          if ( r < selfAt( q, N, w, d ) - slack ) { sum += r; hits += 1.; }
        }
        hits = share( hits );
        sum = share( sum );
        if ( hits < 0.05 ) return 1.0;
        float block = clamp( sum / hits, n, d );
        wide = clamp( shadowRadius * ( d - block ) / ( block * d ), 2. / shadowMapSize.x, 0.13 );
      #endif
      float lit = 0.;
      for ( int i = 0; i < SOFT_TAPS; i ++ ) {
        vec2 o = spiral( i, SOFT_TAPS, a + 1. ) * wide;
        vec3 q = dir + T * o.x + B * o.y;
        lit += step( selfAt( q, N, w, d ) - slack, reachOf( shadowMap, q, n, f ) );
      }
      return lit / float( SOFT_TAPS );
    }
    float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float n, float f ) {
      float lit = lampReach( shadowMap, shadowMapSize, shadowRadius, shadowCoord, n, f );
      lit = mix( 1.0, clamp( share( lit ), 0., 1. ), shadowIntensity );
      #ifdef LAMP_LIT
        lampLit = lit;
      #endif
      return lit;
    }
  #endif
  #endif
#endif
`;
{
  const src = C.shadowmap_pars_fragment;
  const b = src.lastIndexOf("#if NUM_SUN_LIGHT_SHADOWS > 0"), a = src.lastIndexOf("#else", src.lastIndexOf("float getShadow(", b)), c = src.lastIndexOf("#elif defined( SHADOWMAP_TYPE_BASIC )");
  if (a < 0 || b < a || c < b) throw new Error("three changed its shadow shader");
  C.shadowmap_pars_fragment = src.slice(0, a) + flat + src.slice(b + "#if NUM_SUN_LIGHT_SHADOWS > 0".length, c) + round;
}

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;
// The map of stains (world/stains.js)
export const stain = { stainMap: { value: blank }, stainStep: { value: new THREE.Vector2(1, 1) }, stainInk: { value: 0 } };
export const deskSize = { value: new THREE.Vector2(48, 30) }; // set by the level
// Dark marble (world/bench.js): its pictures, the stains painted on it and what it mirrors
export const marble = { marbleColor: { value: blank }, marbleDepth: { value: blank }, benchMarks: { value: blank }, mirrorMap: { value: blank }, mirrorView: { value: new THREE.Matrix4() }, mirrorPower: { value: 0 } };
const shared = { deskSize, deskAir: { value: blank }, airPower: { value: 0 }, stainGrain: maps.grime, ...stain };

const f = (n) => Number(n).toFixed(4);
// Bumps, dust and marks all end up as changes to: normal, diffuseColor, roughnessFactor, metalnessFactor
const PHOTO = `
  float worn = 0.;
  {
    vec3 at = vSkin, side = abs( normalize( vSkinN ) );
    int a = side.x > side.y && side.x > side.z ? 0 : side.y > side.z ? 1 : 2, a1 = ( a + 1 ) % 3, a2 = ( a + 2 ) % 3;
    vec3 dx = dFdx( at ), dy = dFdy( at ), push = vec3( 0. );
    vec2 uv = vec2( at[ a1 ], at[ a2 ] ), ux = vec2( dx[ a1 ], dx[ a2 ] ), uy = vec2( dy[ a1 ], dy[ a2 ] );
    vec4 d = textureGrad( skinMap, uv * skinA.x, ux * skinA.x, uy * skinA.x ), g = textureGrad( grimeMap, uv * .13, ux * .13, uy * .13 );
    push[ a1 ] = d.r * 2. - 1.; push[ a2 ] = 1. - d.g * 2.;
    #ifdef WORN
      vec4 old = textureGrad( wearMap, uv * skinC.x, ux * skinC.x, uy * skinC.x );
    #endif
    #if SIDES > 1
      int b = side[ a1 ] > side[ a2 ] ? a1 : a2, b1 = ( b + 1 ) % 3, b2 = ( b + 2 ) % 3;
      float k = side[ a ] > .92 ? 0. : clamp( .5 - ( side[ a ] - side[ b ] ) * 2.5, 0., .5 );
      if ( k > 0. ) {
        uv = vec2( at[ b1 ], at[ b2 ] ); ux = vec2( dx[ b1 ], dx[ b2 ] ); uy = vec2( dy[ b1 ], dy[ b2 ] );
        vec4 d2 = textureGrad( skinMap, uv * skinA.x, ux * skinA.x, uy * skinA.x ), g2 = textureGrad( grimeMap, uv * .13, ux * .13, uy * .13 );
        vec3 push2 = vec3( 0. );
        push2[ b1 ] = d2.r * 2. - 1.; push2[ b2 ] = 1. - d2.g * 2.;
        push = mix( push, push2, k ); d = mix( d, d2, k ); g = mix( g, g2, k );
        #ifdef WORN
          old = mix( old, textureGrad( wearMap, uv * skinC.x, ux * skinC.x, uy * skinC.x ), k );
        #endif
      }
    #endif
    normal = normalize( normal + vToView * push * skinA.y * faceDirection );
    diffuseColor.rgb *= clamp( 1. + ( d.a - .5 ) * 2. * skinA.w + ( g.r - .5 ) * .35 * skinA.w, .2, 1.8 );
    roughnessFactor *= clamp( 1. + ( d.b - .5 ) * 2. * skinA.z + ( g.r - .5 ) * .5, .3, 1.8 );
    // Rubbed edges: patchy, never a clean outline
    worn = smoothstep( .15, .75, vEdge * ( .35 + g.r * 1.1 + d.a * .3 ) ) * skinB.x;
    diffuseColor.rgb = mix( diffuseColor.rgb, wearColor, worn * .5 );
    metalnessFactor = mix( metalnessFactor, wearMetal, worn * step( .01, wearMetal ) );
    // Rust or tarnish that eats into it in patches, most of all along the edges
    float eaten = smoothstep( .56, .74, g.r * .7 + d.a * .22 + vEdge * .3 ) * blotch;
    diffuseColor.rgb = mix( diffuseColor.rgb, blotchColor * ( .55 + d.a * .9 ), eaten ); metalnessFactor *= 1. - eaten * .8; roughnessFactor = mix( roughnessFactor, .92, eaten );
    #ifdef WORN
    {
      // Years of hands and oil: some spots darker and greasy, others faded
      diffuseColor.rgb *= mix( 1., .5 + old.b * .85, skinC.w );
      roughnessFactor = clamp( roughnessFactor * ( 1. + ( old.b - .5 ) * .7 * skinC.w ), .05, 1. );
      // Paint lets go in islands, first along the edges. A dark rim shows how thick it was, and rust creeps out from under it
      float bare = 1.;
      if ( skinC.y > 0. ) {
        float gone = old.r - 1. + skinC.y * smoothstep( .3, .02, old.b ) * 1.6 + vEdge * ( .03 + .5 * smoothstep( .35, .9, g.r * .6 + ( 1. - old.b ) * .5 ) );
        bare = smoothstep( 0., .018, gone );
        diffuseColor.rgb = mix( diffuseColor.rgb, blotchColor * 1.4, smoothstep( - .16, 0., gone ) * ( .2 + old.g * .5 ) * skinC.z );
        diffuseColor.rgb = mix( diffuseColor.rgb, primerColor, smoothstep( - .028, - .008, gone ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, underColor * ( .45 + d.a * .9 ), bare );
        metalnessFactor = mix( metalnessFactor, .85, bare ); roughnessFactor = mix( roughnessFactor, .42, bare );
        bareAt = bare;
      }
      // Rust: dark and old inside, orange where it is new
      float rot = smoothstep( 1. - skinC.z, 1.12 - skinC.z, old.g + vEdge * .08 ) * bare;
      vec3 rusty = mix( blotchColor * ( .5 + d.a ), rustColor, smoothstep( .35, .8, fract( old.g * 3.1 ) * .5 + d.a * .5 ) * .75 );
      diffuseColor.rgb = mix( diffuseColor.rgb, rusty, rot * .92 ); metalnessFactor *= 1. - rot * .85; roughnessFactor = mix( roughnessFactor, .93, rot );
      diffuseColor.rgb *= 1. - old.a * pitted * .7;
      // Grease and sawdust gather where it meets the bench
      float low = smoothstep( 1.5, 0., vDesk.y + ( old.b - .5 ) * 1.6 ) * skinC.w;
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * .4 + vec3( .008, .005, .003 ), low * .75 ); roughnessFactor = mix( roughnessFactor, .8, low * .5 );
    }
    #endif
    // Greasy fingers are smoother on matt things and duller on shiny things
    roughnessFactor = mix( roughnessFactor, .42, g.b * g.b * skinB.z * .75 );
    diffuseColor.rgb *= 1. - g.b * skinB.z * .1;
    roughnessFactor = mix( roughnessFactor, .75, g.a * skinB.w * .8 );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.5 + .012, g.a * skinB.w );
    // Dust only lies on top of things
    float up = smoothstep( .5, .95, inverseTransformDirection( normal, viewMatrix ).y ), dust = clamp( up * skinB.y * ( smoothstep( .35, .75, g.r ) * .35 + g.g * .9 ), 0., 1. );
    diffuseColor.rgb = mix( diffuseColor.rgb, dustColor, dust );
    roughnessFactor = clamp( mix( roughnessFactor, .95, dust ), .05, 1. );
    metalnessFactor *= 1. - dust;
  }
`;
const wood = () => { const w = config.materials.desk; return `
  {
    vec2 plank = vec2( vDesk.x, vDesk.z - min( vDesk.y, 0. ) ) / ${f(w.tile)}, px = dFdx( plank ), py = dFdy( plank ); // wraps over the front edge
    #if DEEP > 0
    if ( vDesk.y > -.02 ) {
      vec3 eye = normalize( cameraPosition - vDesk );
      vec2 slide = eye.xz / max( eye.y, .3 ) * ${f(w.depth / w.tile)} / float( DEEP );
      float was = 0., gap = 0.;
      for ( int i = 0; i < DEEP; i ++ ) {
        float low = 1. - textureGrad( deskDepth, plank, px, py ).b;
        gap = low - float( i ) / float( DEEP );
        if ( gap <= 0. ) { plank += slide * ( gap / min( gap - was, -1e-4 ) ); break; }
        was = gap;
        plank -= slide;
      }
    }
    #endif
    vec4 rel = textureGrad( deskDepth, plank, px, py ), marks = texture2D( deskMarks, vec2( vDesk.x / deskSize.x + .5, .5 - vDesk.z / deskSize.y ) );
    vec4 g = texture2D( grimeMap, vDesk.xz * .075 ), g2 = texture2D( grimeMap, vDesk.zx * .021 + .3 );
    vec2 push = ( rel.rg * 2. - 1. ) * ${f(w.bump)};
    normal = normalize( normal + mat3( viewMatrix ) * vec3( push.x, 0., -push.y ) );
    diffuseColor.rgb *= textureGrad( deskColor, plank, px, py ).rgb * vec3( ${w.color.map(f)} ) * ( .72 + g2.r * .56 ) * ( .8 + g.r * .4 );
    diffuseColor.rgb *= mix( .35, 1., smoothstep( .05, .5, rel.b ) ); // dirt sits in the gaps
    roughnessFactor = mix( ${f(w.rough[0])}, ${f(w.rough[1])}, clamp( ( rel.a - .35 ) * 1.6 + ( g2.r - .5 ) * .9, 0., 1. ) );
    roughnessFactor = mix( roughnessFactor, .36, g.b * g.b * ${f(w.prints)} );
    diffuseColor.rgb = mix( diffuseColor.rgb, marks.rgb, marks.a );
    roughnessFactor = mix( roughnessFactor, .3, marks.a * step( marks.r, .3 ) * .6 );
    float dust = clamp( ${f(w.dust)} * ( smoothstep( .45, .8, g2.r ) * .25 + g.g ), 0., 1. );
    diffuseColor.rgb = mix( diffuseColor.rgb, dustColor, dust );
    roughnessFactor = mix( roughnessFactor, .95, dust );
  }
`; };
const stone = () => { const b = config.bench; return `
  {
    vec3 out3 = inverseTransformDirection( nonPerturbedNormal, viewMatrix );
    vec2 slab = ( vDesk.xz + out3.xz * max( - vDesk.y, 0. ) ) / ${f(b.tile)}, px = dFdx( slab ), py = dFdy( slab ); // carries on over the edges
    vec4 rel = textureGrad( marbleDepth, slab, px, py ), marks = texture2D( benchMarks, vec2( vDesk.x / deskSize.x + .5, .5 - vDesk.z / deskSize.y ) );
    vec4 g = texture2D( grimeMap, vDesk.xz * .075 ), g2 = texture2D( grimeMap, vDesk.zx * .023 + .3 );
    vec2 push = ( rel.rg * 2. - 1. ) * ${f(b.bump)};
    normal = normalize( normal + mat3( viewMatrix ) * vec3( push.x, 0., - push.y ) );
    diffuseColor.rgb *= textureGrad( marbleColor, slab, px, py ).rgb * ( .75 + g2.r * .5 );
    roughnessFactor = mix( ${f(b.rough[0])}, ${f(b.rough[1])}, clamp( rel.a * .8 + ( g2.r - .5 ) * 1.1, 0., 1. ) );
    // Fingers, dust and old cleaning streaks
    float dirt = clamp( ${f(b.dirt)} * ( smoothstep( .5, .8, g.r ) * .4 + g.g * .8 + g.b * g.b * .6 + g.a * .3 + smoothstep( .5, .78, g2.r ) * .35 ), 0., 1. );
    diffuseColor.rgb = mix( diffuseColor.rgb, dustColor * .55, dirt * .28 );
    roughnessFactor = mix( roughnessFactor, .8, dirt );
    // Broken edges show raw, dull stone
    float raw = smoothstep( .97, .8, out3.y ) * step( -.5, vDesk.y ) * smoothstep( .02, .12, min( deskSize.x * .5 - abs( vDesk.x ), deskSize.y * .5 - abs( vDesk.z ) ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .2, .205, .2 ) * ( .6 + g.r * .8 ), raw * .6 );
    roughnessFactor = mix( roughnessFactor, .9, max( raw, step( vDesk.y, -.5 ) * .5 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, marks.rgb, marks.a );
    roughnessFactor = mix( roughnessFactor, .85, min( 1., marks.a * 2.2 ) );
  }
`; };
// What the marble mirrors. The duller the spot, the weaker and blurrier. Fresh blood on it shines too.
const MIRROR = `
  #if GLOSS > 0
  if ( vDesk.y > -.01 && mirrorPower > 0. ) {
    vec4 seen = mirrorView * vec4( vDesk, 1. );
    float shine = 1. - smoothstep( .16, .66, roughnessFactor );
    if ( shine > 0. && seen.w > 0. ) {
      vec3 bent = inverseTransformDirection( normal, viewMatrix );
      vec2 uv = seen.xy / seen.w + bent.xz * .04, size = vec2( textureSize( mirrorMap, 0 ) );
      float blur = 1. + roughnessFactor * 4., turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.283;
      vec3 sum = vec3( 0. );
      for ( int i = 0; i < 4; i ++ ) { float a = turn + float( i ) * 1.571; sum += min( textureLod( mirrorMap, uv + vec2( cos( a ), sin( a ) ) * exp2( blur ) * .4 / size, blur ).rgb, vec3( 4. ) ); }
      float facing = .04 + .96 * pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 5. );
      reflectedLight.indirectSpecular += sum * .25 * facing * shine * mirrorPower;
    }
  }
  #endif
`;
// Blood. It only shows in the duck's light, or the Hatchling's.
const STAIN = `
  #if NUM_POINT_LIGHTS > 0
  {
    vec2 spot = vec2( vStain.x / deskSize.x + .5, .5 - vStain.z / deskSize.y ), sx = dFdx( spot ), sy = dFdy( spot ), gx = dFdx( vStain.xz ), gy = dFdy( vStain.xz );
    if ( vStain.w > .5 ) {
      vec2 wetDry = textureGrad( stainMap, spot, sx, sy ).rg;
      if ( wetDry.r + wetDry.g > .06 ) {
        float seen = 0.;
        for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) seen = max( seen, dot( pointLights[ i ].color, vec3( .4 ) ) * getDistanceAttenuation( length( pointLights[ i ].position + vViewPosition ), pointLights[ i ].distance, pointLights[ i ].decay ) );
        vec3 base = nonPerturbedNormal;
        float steep = 1. - smoothstep( .3, .8, inverseTransformDirection( base, viewMatrix ).y );
        float grain = textureGrad( stainGrain, vStain.xz * .31, gx * .31, gy * .31 ).r - .5, fine = textureGrad( stainGrain, vStain.zx * 1.1, gx.yx * 1.1, gy.yx * 1.1 ).r - .5;
        seen = smoothstep( .01, .35, seen ) * mix( 1., .8, steep );
        if ( vStain.y < -.02 ) seen *= smoothstep( -.15 - 1.1 * clamp( .5 + fine * 2.2, 0., 1. ), -.1, vStain.y ); // runs down the edge of the desk
        float wet = smoothstep( .27, .36, wetDry.r + grain * .1 + fine * .08 ), dry = smoothstep( .25, .42, wetDry.g + grain * .22 + fine * .16 ) * ( 1. - wet );
        float thick = smoothstep( .35, .9, wetDry.r ), crust = smoothstep( .45, .85, wetDry.g );
        // Dry blood cracks where it is thick
        float crack = 0.;
        if ( dry * crust > .02 ) {
          vec2 p = vStain.xz * 6.5 + fine * .5, cell = floor( p ); float a = 9., b = 9.;
          for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) {
            vec2 q = cell + vec2( x, y ), h = fract( sin( vec2( dot( q, vec2( 127.1, 311.7 ) ), dot( q, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
            float r = distance( p, q + h ); if ( r < a ) { b = a; a = r; } else b = min( b, r );
          }
          crack = ( 1. - smoothstep( .03, .13, b - a ) ) * crust;
        }
        dry *= ( 1. - crack * .85 ) * ( .82 + .18 * crust ) * seen; wet *= seen;
        float rim = 1. - smoothstep( .36, .52, wetDry.g );
        vec3 old = mix( mix( vec3( .1, .02, .01 ), vec3( .04, .007, .004 ), rim ), vec3( .075, .034, .013 ), stainInk ), fresh = mix( mix( vec3( .27, .004, .004 ), vec3( .075, .001, .001 ), thick ), vec3( .006, .008, .016 ), stainInk );
        diffuseColor.rgb = mix( mix( diffuseColor.rgb, old * ( 1. + fine * .8 ), dry * .93 ), fresh, wet * .96 );
        roughnessFactor = mix( mix( roughnessFactor, .93, dry ), .13 + .12 * ( 1. - thick ), wet );
        metalnessFactor *= 1. - max( wet, dry );
        vec2 rise = vec2( textureGrad( stainMap, spot + vec2( stainStep.x, 0. ), sx, sy ).r - textureGrad( stainMap, spot - vec2( stainStep.x, 0. ), sx, sy ).r, textureGrad( stainMap, spot + vec2( 0., stainStep.y ), sx, sy ).r - textureGrad( stainMap, spot - vec2( 0., stainStep.y ), sx, sy ).r );
        normal = normalize( mix( normal, base, wet * .75 ) + mat3( viewMatrix ) * vec3( - rise.x, 0., rise.y ) * wet * 1.3 );
      }
    }
  }
  #endif
`;
// Light that sinks in and comes out again (flesh, leaves, paper), and a thin edge of light on monsters
const SOFT = `
  #if NUM_POINT_LIGHTS > 0
  {
    vec3 toLamp = pointLights[ 0 ].position + vViewPosition;
    float reach = length( toLamp ), face = dot( normal, toLamp / reach ), over = clamp( ( face + .6 ) / 1.6, 0., 1. );
    vec3 fall = pointLights[ 0 ].color * getDistanceAttenuation( reach, pointLights[ 0 ].distance, pointLights[ 0 ].decay ) * RECIPROCAL_PI;
    float through = pow( clamp( dot( normalize( vViewPosition ), - normalize( toLamp / reach + normal * .4 ) ), 0., 1. ), 3. );
    reflectedLight.directDiffuse += fall * lampLit * softColor * ( max( over * over - max( face, 0. ), 0. ) + through * .5 );
    float thin = pow( 1. - clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), 3. );
    reflectedLight.directSpecular += rimColor * rimPower * thin * ( .2 + min( fall, vec3( 6. ) ) );
  }
  #endif
`;

// Tells the bloom which pixels make their own light (see post.js)
const GLOWS = (k) => `#ifdef OPAQUE
  gl_FragColor.a = 1. + ${k};
#endif`;
THREE.MeshBasicMaterial.prototype.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${GLOWS("1.")}`); };

export function surface(s) {
  const kind = this?.userData?.skin, isDesk = kind === "desk", isStone = kind === "marble", isWet = kind === "wet", photo = kind && !isDesk && !isStone && !isWet, soft = photo && (config.materials.kinds[kind].soft || config.materials.kinds[kind].rimPower), isWorn = photo && config.materials.kinds[kind].worn;
  Object.assign(s.uniforms, shared, photo ? uniformsFor(kind) : isWet ? { mirrorMap: marble.mirrorMap, mirrorView: marble.mirrorView, mirrorPower: marble.mirrorPower } : isStone ? { ...marble, grimeMap: maps.grime, dustColor: { value: new THREE.Color(config.materials.dustColor) } } : isDesk ? { deskColor: maps.deskColor, deskDepth: maps.deskDepth, grimeMap: maps.grime, deskMarks: marks, dustColor: { value: new THREE.Color(config.materials.dustColor) } } : {});
  const { blockers, taps, sides, deep, gloss } = quality.now;
  s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 home; varying vec4 vStain; varying vec3 vDesk;${photo ? "\nattribute float edge; varying vec3 vSkin, vSkinN; varying float vEdge; flat varying mat3 vToView;" : ""}`).replace("#include <project_vertex>", `#include <project_vertex>
    vec4 onDesk = vec4( transformed, 1. );
    #ifdef USE_INSTANCING
      onDesk = instanceMatrix * onDesk;
    #endif
    vDesk = ( modelMatrix * onDesk ).xyz;
    vStain = home.w == 1. ? vec4( 0. ) : vec4( home.w > 1.5 ? vDesk : home.xyz, 1. );
    ${photo ? `vSkin = position; vSkinN = normal; vEdge = edge; vToView = normalMatrix;
    #ifdef USE_INSTANCING
      vSkin += fract( float( gl_InstanceID ) * vec3( .618, .755, .57 ) ) * 9.;
      vToView = vToView * mat3( instanceMatrix );
    #endif
    vToView /= length( vToView[ 0 ] );` : ""}`);
  s.fragmentShader = `${isWorn ? "#define WORN\n" : ""}#define SOFT_TAPS ${taps}\n#define BLOCKER_TAPS ${blockers}\n#define SIDES ${sides}\n#define DEEP ${deep}\n#define GLOSS ${gloss > 0 ? 1 : 0}\n#define LAMP_LIT\n${s.fragmentShader}`
    .replace("#include <common>", `#include <common>\nfloat lampLit = 1.; varying vec3 vDesk; varying vec4 vStain; uniform sampler2D stainMap, stainGrain; uniform vec2 stainStep; uniform float stainInk; uniform vec2 deskSize; uniform sampler2D deskAir; uniform float airPower;
      ${photo ? "varying vec3 vSkin, vSkinN; varying float vEdge; flat varying mat3 vToView; uniform sampler2D skinMap; uniform vec4 skinA, skinB; uniform vec3 wearColor, softColor, rimColor, blotchColor; uniform float wearMetal, rimPower, blotch;" : ""}
      ${isWorn ? "float bareAt = 0.; uniform sampler2D wearMap; uniform vec4 skinC; uniform vec3 underColor, primerColor; uniform float pitted; const vec3 rustColor = vec3( .235, .078, .018 );" : ""}
      ${isDesk ? "uniform sampler2D deskColor, deskDepth, deskMarks;" : isStone ? "uniform sampler2D marbleColor, marbleDepth, benchMarks, mirrorMap; uniform mat4 mirrorView; uniform float mirrorPower;" : isWet ? "uniform sampler2D mirrorMap; uniform mat4 mirrorView; uniform float mirrorPower;" : ""} ${kind && !isWet ? "uniform sampler2D grimeMap; uniform vec3 dustColor;" : ""}`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${photo ? PHOTO : isDesk ? wood() : isStone ? stone() : ""}`)
    .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${isWorn ? "#ifdef USE_CLEARCOAT\n material.clearcoat *= 1. - bareAt;\n#endif" : ""}`) // no varnish where the paint is gone
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${STAIN}`)
    .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${soft ? SOFT : isStone || isWet ? MIRROR : ""}`)
    .replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${GLOWS("clamp( dot( totalEmissiveRadiance, vec3( .4 ) ), 0., 1. )")}`)
    .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
      #ifndef USE_LIGHTMAP
        vec3 facing = inverseTransformDirection( geometryNormal, viewMatrix );
        irradiance += texture2D( deskAir, vDesk.xz / vec2( 48., 30. ) + .5 ).rgb * airPower * ( .3 + 1.2 * max( dot( facing, vec3( -.86, .44, -.27 ) ), 0. ) );
      #endif`);
}
export const marks = { value: blank }; // coffee rings and scratches on the desk, painted in world/art.js
THREE.MeshStandardMaterial.prototype.onBeforeCompile = surface;
THREE.MeshStandardMaterial.prototype.customProgramCacheKey = function () { const k = this.userData.skin, m = config.materials.kinds[k]; return JSON.stringify(quality.now) + (k === "desk" || k === "marble" || k === "wet" ? k : m ? `photo${!!(m.soft || m.rimPower)}${!!m.worn}` : "") + this.onBeforeCompile.toString(); };

export async function loadAir({ url, scale } = {}) {
  if (!url) return () => {};
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  shared.deskAir.value = t;
  return (k) => { shared.airPower.value = scale * k; };
}

// The dark room around the desk. Only seen as a faint glint in metal, glass and glaze.
export async function loadRoom(renderer, scene) {
  const t = await new THREE.TextureLoader().loadAsync("/light/room.webp");
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  const maker = new THREE.PMREMGenerator(renderer);
  scene.environment = maker.fromEquirectangular(t).texture;
  maker.dispose();
  t.dispose();
}
