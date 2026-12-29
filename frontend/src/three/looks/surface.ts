import { type Material, type MeshStandardMaterial, ShaderChunk, Vector2 } from "three";

// What makes the standard material read as a photographed one: machined and
// cast micro-surfaces, and occlusion of the studio's light by the scene.

// Values the camera sets before every exposure; shared by all materials.
export const EXPOSURE = {
    // 1 while a still is being exposed, 0 in the moving preview.
    settle: { value: 0 },
    // Changes per exposure, so grain averages out into smooth brushing.
    seed: { value: new Vector2() },
};

export const GRAINS = {
    none: 0,
    // Lathe marks: circles on end faces, rings on walls.
    turned: 1,
    // Bead-blasted or cast skin.
    cast: 2,
    // Stacked electrical steel sheets.
    sheets: 3,
    // Broken stone and pressed powder.
    rough: 4,
    // Enamelled wire or satin plastic: only faint waviness.
    satin: 5,
} as const;
export type Grain = keyof typeof GRAINS;

export interface Surface {
    grain: Grain;
    // Reach of the part in scene units; marks scale with it.
    size: number;
    // Geometry carries its own turning axis (`grainPos`, `grainAxis`).
    own?: boolean;
    // Clear body: only what it reflects is opaque.
    glass?: boolean;
    // Draws the cut face of a wedge; see cutMaterial.
    cut?: boolean;
}

const VERTEX_HEAD = /* glsl */ `
#ifdef GRAIN_OWN
    attribute vec3 grainPos;
    attribute vec3 grainAxis;
#endif
varying vec3 vGrain;
varying vec3 vAxis;
varying vec3 vRadial;
varying float vAlong;
varying vec3 vWorldAt;
`;

const VERTEX_BODY = /* glsl */ `
{
    #ifdef GRAIN_OWN
        vec3 gp = grainPos;
        vec3 ga = grainAxis;
    #else
        vec3 gp = position;
        vec3 ga = vec3(0.0, 0.0, 1.0);
    #endif
    vec3 gr = gp - ga * dot(gp, ga);
    vGrain = gp;
    vAlong = dot(gp, ga);
    mat3 im = mat3(1.0);
    vec4 wp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
        im = mat3(instanceMatrix);
        wp = instanceMatrix * wp;
    #endif
    vAxis = normalMatrix * (im * ga);
    vRadial = normalMatrix * (im * gr);
    vWorldAt = (modelMatrix * wp).xyz;
}
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform float settle;
uniform vec2 seed;
uniform float grainSize;
varying vec3 vGrain;
varying vec3 vAxis;
varying vec3 vRadial;
varying float vAlong;
varying vec3 vWorldAt;
float g1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float g3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float line1(float x) { float i = floor(x); float f = fract(x); return mix(g1(i), g1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float cloud(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(g3(i), g3(i + vec3(1,0,0)), f.x), mix(g3(i + vec3(0,1,0)), g3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(g3(i + vec3(0,0,1)), g3(i + vec3(1,0,1)), f.x), mix(g3(i + vec3(0,1,1)), g3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// A different start per pixel, then even steps from one exposure to the next,
// so the grain averages out in a few dozen exposures.
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))) + seed.x); }
float dither2(vec2 p) { return fract(52.9829189 * fract(dot(p.yx + 47.0, vec2(0.06711056, 0.00583715))) + seed.y); }
`;

// Runs after the geometric normal is known.
const GRAIN_BODY = /* glsl */ `
{
    vec3 q = vGrain / grainSize;
    float smudge = cloud(q * 3.1 + 4.0);
    roughnessFactor *= 0.92 + 0.18 * smudge;
    #if GRAIN == 1
        vec3 ax = normalize(vAxis);
        bool face = abs(dot(normal, ax)) > 0.7;
        float c = (face ? length(vRadial) : vAlong) / grainSize;
        vec3 across = face ? normalize(vRadial + 1e-5) : ax;
        float w = fwidth(c);
        float marks = (line1(c * 190.0) - 0.5) * (1.0 - smoothstep(0.002, 0.008, w)) + (line1(c * 46.0) - 0.5) * (1.0 - smoothstep(0.008, 0.03, w));
        float spread = (dither(gl_FragCoord.xy) - 0.5) * 0.2 * settle;
        normal = normalize(normal + across * (marks * 0.06 + spread));
        diffuseColor.rgb *= 0.95 + 0.1 * line1(c * 90.0);
    #elif GRAIN == 2
        vec3 s = q * 85.0;
        float w2 = length(fwidth(s));
        vec3 bump = vec3(cloud(s), cloud(s + 31.0), cloud(s + 67.0)) - 0.5;
        normal = normalize(normal + bump * 0.16 * (1.0 - smoothstep(0.7, 2.2, w2)));
        diffuseColor.rgb *= 0.95 + 0.1 * cloud(q * 11.0);
    #elif GRAIN == 3
        vec3 ax3 = normalize(vAxis);
        float wall = 1.0 - smoothstep(0.3, 0.7, abs(dot(normal, ax3)));
        float n3 = vAlong / grainSize * 52.0;
        float w3 = fwidth(n3);
        float sheet = fract(n3);
        float gap = smoothstep(0.0, 0.14, sheet) * smoothstep(1.0, 0.86, sheet);
        float seen = wall * (1.0 - smoothstep(0.3, 0.9, w3));
        diffuseColor.rgb *= mix(1.0, (0.3 + 0.7 * gap) * (0.82 + 0.36 * g1(floor(n3))), seen);
        normal = normalize(normal + ax3 * (sheet - 0.5) * 0.3 * seen);
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 1.15, wall);
    #elif GRAIN == 4
        // Broken faces at three scales, with darker hollows and bright flecks.
        vec3 b4 = vec3(0.0);
        float hollow = 0.0;
        vec3 s4 = q * 17.0;
        float a4 = 1.0;
        for (int k = 0; k < 4; k++) {
            float fade = 1.0 - smoothstep(0.8, 2.4, length(fwidth(s4)));
            vec3 r4 = vec3(cloud(s4), cloud(s4 + 31.0), cloud(s4 + 67.0));
            b4 += (r4 - 0.5) * a4 * fade;
            hollow += abs(r4.x - 0.5) * a4 * fade;
            s4 = s4 * 2.3 + 11.0;
            a4 *= 0.72;
        }
        normal = normalize(normal + b4 * 0.85);
        diffuseColor.rgb *= 0.34 + 0.55 * smoothstep(0.0, 0.7, hollow) + 0.12 * smudge;
    #elif GRAIN == 5
        vec3 b5 = vec3(cloud(q * 24.0), cloud(q * 24.0 + 31.0), cloud(q * 24.0 + 67.0)) - 0.5;
        normal = normalize(normal + b5 * 0.035);
    #endif
}
`;

// The key light is light 0. Lights 1 and 2 carry no light: they point at
// random patches of the studio, and their shadow maps say whether this point
// can see that patch. Averaged over many exposures that is the exact share of
// the surroundings a point sees, and the exact share its reflection sees.
export const OCCLUSION = /* glsl */ `
#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 2 )
{
    float s1 = 1.0;
    float s2 = 1.0;
    if ( receiveShadow ) {
        s1 = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1.0, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, SHADOW_AT( 1 ) );
        s2 = getShadow( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, 1.0, directionalLightShadows[ 2 ].shadowBias, directionalLightShadows[ 2 ].shadowRadius, SHADOW_AT( 2 ) );
    }
    vec3 d1 = directionalLights[ 1 ].direction;
    vec3 d2 = directionalLights[ 2 ].direction;
    vec3 bounce = reflect( - geometryViewDir, geometryNormal );
    float seenAll = 2.0 * ( max( dot( geometryNormal, d1 ), 0.0 ) * s1 + max( dot( geometryNormal, d2 ), 0.0 ) * s2 );
    float b1 = max( dot( bounce, d1 ), 0.0 );
    float b2 = max( dot( bounce, d2 ), 0.0 );
    float seenBounce = 4.0 * ( b1 * b1 * b1 * s1 + b2 * b2 * b2 * s2 );
    float live = 0.45 + 0.275 * ( s1 + s2 );
    #if defined( RE_IndirectDiffuse )
        iblIrradiance *= mix( live, seenAll, settle );
        irradiance *= mix( live, seenAll, settle );
    #endif
    #if defined( RE_IndirectSpecular )
        radiance *= mix( live, seenBounce, settle );
    #endif
}
#endif
`;

const CUT_HEAD = /* glsl */ `
uniform vec3 apex;
uniform vec3 na;
uniform vec3 nb;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
vec3 cutAt;
vec3 cutFace;
vec3 cutView;
`;

// Where the viewer looks into the removed quarter and sees the inside of a
// body, they are looking at the cut face. The fragment moves to the point
// where the sight line leaves the quarter, and is lit there as a flat, milled
// surface.
const CUT_FIND = /* glsl */ `
{
    vec3 rel = vWorldAt - apex;
    if (dot(rel, na) > 0.0 && dot(rel, nb) > 0.0) discard;
    vec3 rd = normalize(vWorldAt - cameraPosition);
    vec3 ro = cameraPosition - apex;
    float da = dot(rd, na);
    float db = dot(rd, nb);
    float ta = da < 0.0 ? - dot(ro, na) / da : 1e9;
    float tb = db < 0.0 ? - dot(ro, nb) / db : 1e9;
    cutAt = cameraPosition + rd * min(ta, tb);
    cutFace = ta < tb ? na : nb;
    cutView = - (viewMatrix * vec4(cutAt, 1.0)).xyz;
}
`;

const CUT_NORMAL = /* glsl */ `
{
    vec3 cutAxis = normalize(cross(na, nb));
    vec3 cutSide = cross(cutAxis, cutFace);
    vec3 local = cutAt - apex;
    float c = dot(local, normalize(cutAxis * 0.35 + cutSide)) / grainSize;
    float w = fwidth(c);
    float marks = (line1(c * 120.0) - 0.5) * (1.0 - smoothstep(0.003, 0.012, w));
    float spread = (dither(gl_FragCoord.xy) - 0.5) * 0.16 * settle;
    vec3 n = normalize(cutFace + cutSide * (marks * 0.05 + spread));
    normal = normalize((viewMatrix * vec4(n, 0.0)).xyz);
    roughnessFactor *= 0.9 + 0.2 * cloud(local / grainSize * 4.0);
}
`;

const swap = (source: string, from: string, to: string) => source.split(from).join(to);

export function dress(material: MeshStandardMaterial, surface: Surface, cutUniforms?: Record<string, { value: unknown }>): void {
    const { grain, size, own, glass, cut } = surface;
    const defines = `#define GRAIN ${cut ? 0 : GRAINS[grain]}\n${own ? "#define GRAIN_OWN\n" : ""}`;
    const m = material as Material;
    m.customProgramCacheKey = () => `${defines}${glass}${cut}`;
    m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, EXPOSURE, { grainSize: { value: size } }, cutUniforms);
        shader.vertexShader =
            defines + VERTEX_HEAD + swap(shader.vertexShader, "#include <worldpos_vertex>", `#include <worldpos_vertex>\n${VERTEX_BODY}`);
        let f = defines + FRAGMENT_HEAD + (cut ? CUT_HEAD : "") + shader.fragmentShader;
        let begin = ShaderChunk.lights_fragment_begin;
        let coord = "#define SHADOW_AT( i ) vDirectionalShadowCoord[ i ]\n";
        if (cut) {
            begin = swap(swap(begin, "vViewPosition", "cutView"), "vDirectionalShadowCoord[ i ]", "( directionalShadowMatrix[ i ] * vec4( cutAt + cutFace * directionalLightShadows[ i ].shadowNormalBias, 1.0 ) )");
            coord = "#define SHADOW_AT( i ) ( directionalShadowMatrix[ i ] * vec4( cutAt + cutFace * directionalLightShadows[ i ].shadowNormalBias, 1.0 ) )\n";
            f = swap(f, "#include <clipping_planes_fragment>", CUT_FIND);
        }
        f = swap(f, "#include <normal_fragment_maps>", cut ? CUT_NORMAL : GRAIN_BODY);
        f = swap(f, "#include <lights_fragment_begin>", begin);
        f = swap(f, "#include <lights_fragment_end>", `${coord}${OCCLUSION}\n#include <lights_fragment_end>`);
        if (glass) {
            // Reflections stay whole however clear the body is; the body only
            // tints, more where the sight line runs along the wall.
            f = swap(
                f,
                "#include <opaque_fragment>",
                `float edgeOn = 1.0 - abs( dot( normal, geometryViewDir ) );
                float body = opacity * ( 0.012 + 0.3 * edgeOn * edgeOn * edgeOn * edgeOn );
                gl_FragColor = vec4( totalSpecular * opacity + ( diffuseColor.rgb * 0.7 + totalEmissiveRadiance ) * body, body * 0.9 );`,
            );
            f = swap(f, "#include <premultiplied_alpha_fragment>", "");
        }
        shader.fragmentShader = f;
    };
}
