import { BackSide, Color, DoubleSide, ShaderMaterial, Vector3 } from "three";
import { CORE_CYAN } from "./palette";

const PLACE = /* glsl */ `
    vec4 local = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
        local = instanceMatrix * local;
        n = mat3(instanceMatrix) * n;
    #endif
    vec4 world = modelMatrix * local;
`;

// Glass: clear face on, bright at grazing angles.
export function glassMaterial(tint: string): ShaderMaterial {
    return new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { tint: { value: new Color(tint) }, opacity: { value: 1 }, lift: { value: 0 } },
        vertexShader: /* glsl */ `
            varying vec3 vN;
            varying vec3 vV;
            void main() {
                ${PLACE}
                vN = normalize(mat3(modelMatrix) * n);
                vV = normalize(cameraPosition - world.xyz);
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: /* glsl */ `
            uniform vec3 tint;
            uniform float opacity;
            uniform float lift;
            varying vec3 vN;
            varying vec3 vV;
            void main() {
                float facing = abs(dot(normalize(vN), normalize(vV)));
                float rim = pow(1.0 - facing, 2.6);
                float sheen = pow(max(0.0, dot(normalize(vN), normalize(vec3(0.3, 0.8, 0.5)))), 24.0);
                float a = 0.035 + rim * 0.5 + sheen * 0.16 + lift * 0.2;
                gl_FragColor = vec4(mix(tint, vec3(1.0), rim * 0.35 + sheen * 0.5), a * opacity);
                #include <colorspace_fragment>
            }`,
    });
}

export interface Wedge {
    apex: Vector3;
    a: Vector3;
    b: Vector3;
}

// The cut face of a solid. Drawn on back faces: where the viewer looks into
// the removed quarter and sees the inside of a body, they are looking at the
// cut, so the fragment is coloured by the point where the sight line leaves
// the quarter, which gives each cut plane its own tone and a hatch that stays
// put on the plane.
export function cutMaterial(color: string, wedge: Wedge, pitch: number): ShaderMaterial {
    return new ShaderMaterial({
        side: BackSide,
        uniforms: {
            color: { value: new Color(color) },
            hatch: { value: new Color(CORE_CYAN) },
            opacity: { value: 1 },
            lift: { value: 0 },
            apex: { value: wedge.apex },
            na: { value: wedge.a },
            nb: { value: wedge.b },
            pitch: { value: pitch },
        },
        vertexShader: /* glsl */ `
            varying vec3 vP;
            void main() {
                ${PLACE}
                vP = world.xyz;
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: /* glsl */ `
            uniform vec3 color;
            uniform vec3 hatch;
            uniform float opacity;
            uniform float lift;
            uniform vec3 apex;
            uniform vec3 na;
            uniform vec3 nb;
            uniform float pitch;
            varying vec3 vP;
            void main() {
                vec3 rel = vP - apex;
                if (dot(rel, na) > 0.0 && dot(rel, nb) > 0.0) discard;
                vec3 rd = normalize(vP - cameraPosition);
                vec3 ro = cameraPosition - apex;
                float da = dot(rd, na);
                float db = dot(rd, nb);
                float ta = -dot(ro, na) / da;
                float tb = -dot(ro, nb) / db;
                float leaveA = da < 0.0 ? ta : 1e9;
                float leaveB = db < 0.0 ? tb : 1e9;
                float t = min(leaveA, leaveB);
                bool onA = leaveA < leaveB;
                vec3 axis = cross(na, nb);
                vec3 c = ro + rd * t;
                float u = dot(c, axis) + dot(c, onA ? nb : na);
                float w = fwidth(u) / pitch;
                float s = abs(fract(u / pitch) - 0.5);
                float line = 1.0 - smoothstep(0.07, 0.07 + w, s);
                // Too fine to draw: settle to the average instead of moire.
                line = mix(line, 0.14, smoothstep(0.25, 0.6, w));
                vec3 base = color * (onA ? 1.0 : 0.72);
                gl_FragColor = vec4(mix(base, hatch, line * (onA ? 0.5 : 0.36)) + lift * vec3(0.05, 0.3, 0.3), opacity);
                #include <colorspace_fragment>
            }`,
    });
}

// Ink outline: back faces pushed out a fixed number of pixels.
export function inkMaterial(color: string): ShaderMaterial {
    return new ShaderMaterial({
        side: BackSide,
        uniforms: { color: { value: new Color(color) }, opacity: { value: 1 }, view: { value: new Vector3(1, 1, 1.4) } },
        vertexShader: /* glsl */ `
            uniform vec3 view;
            void main() {
                ${PLACE}
                vec4 clip = projectionMatrix * viewMatrix * world;
                vec3 vn = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
                clip.xy += normalize(vn.xy + 1e-5) * view.z * 2.0 / view.xy * clip.w;
                gl_Position = clip;
            }`,
        fragmentShader: /* glsl */ `
            uniform vec3 color;
            uniform float opacity;
            void main() {
                gl_FragColor = vec4(color, opacity);
                #include <colorspace_fragment>
            }`,
    });
}
