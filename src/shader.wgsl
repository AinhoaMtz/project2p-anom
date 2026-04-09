// =============================================================================
// shader.ts  --  WGSL shader source exported as a string
// 2nd Midterm: Object-order graphics pipeline
//
// render_mode values:
//   0  Gouraud    per-vertex lighting                    (req. 8)
//   1  Phong      per-fragment Blinn-Phong               (req. 8)
//   2  Normals    world-space normals as RGB             (req. 6)
//   3  Wireframe  barycentric edges + z-buffer           (req. 11)
//   4  Texture    spherical-UV texture x Phong           (req. 10)
// =============================================================================

export const SHADER_SRC = /* wgsl */`

// ── Uniform buffer (one per SceneObject) ──────────────────────────────────────
struct Uniforms {
  mvp         : mat4x4<f32>,   // Model-View-Projection
  model       : mat4x4<f32>,   // Model -> World
  normalMat   : mat4x4<f32>,   // transpose(inverse(model)) -- transforms normals
  view        : mat4x4<f32>,   // View matrix

  lightPos    : vec3<f32>,
  _p0         : f32,

  lightColor  : vec3<f32>,
  _p1         : f32,

  ambient     : f32,
  diffuse     : f32,
  specular    : f32,
  shininess   : f32,

  camPos      : vec3<f32>,
  render_mode : u32,

  objectColor : vec3<f32>,
  use_texture : u32,

  time        : f32,
  is_selected : u32,
  _p2         : f32,
  _p3         : f32,
};

@group(0) @binding(0) var<uniform> u        : Uniforms;
@group(0) @binding(1) var          tex_samp : sampler;
@group(0) @binding(2) var          tex_img  : texture_2d<f32>;

// ── Vertex layout: [pos3, norm3, bary3, uv2]  11 floats = 44 bytes ────────────
struct VSIn {
  @location(0) position    : vec3<f32>,
  @location(1) normal      : vec3<f32>,
  @location(2) barycentric : vec3<f32>,
  @location(3) uv          : vec2<f32>,
};

struct VSOut {
  @builtin(position) clipPos : vec4<f32>,
  @location(0) worldPos      : vec3<f32>,
  @location(1) worldNormal   : vec3<f32>,
  @location(2) barycentric   : vec3<f32>,
  @location(3) uv            : vec2<f32>,
  @location(4) gouraudColor  : vec3<f32>,
};

// ── Blinn-Phong lighting (req. 8) ─────────────────────────────────────────────
// Used by both Gouraud (vertex stage) and Phong (fragment stage).
// Light is placed above the camera (set in main.ts).
fn blinnPhong(N: vec3<f32>, worldPos: vec3<f32>, baseColor: vec3<f32>) -> vec3<f32> {
  let L = normalize(u.lightPos - worldPos);
  let V = normalize(u.camPos   - worldPos);

  let ambientC = u.ambient * u.lightColor;
  let NdotL    = max(dot(N, L), 0.0);
  let diffuseC = u.diffuse * NdotL * u.lightColor;

  var specC = vec3<f32>(0.0);
  if NdotL > 0.0 {
    let H = normalize(L + V);
    specC = u.specular * pow(max(dot(N, H), 0.0), u.shininess) * u.lightColor;
  }

  return (ambientC + diffuseC + specC) * baseColor;
}

// ── Vertex shader ─────────────────────────────────────────────────────────────
@vertex
fn vs_main(in: VSIn) -> VSOut {
  var out: VSOut;

  let wp4 = u.model     * vec4<f32>(in.position, 1.0);
  let wn4 = u.normalMat * vec4<f32>(in.normal,   0.0);

  out.clipPos     = u.mvp * vec4<f32>(in.position, 1.0);
  out.worldPos    = wp4.xyz;
  out.worldNormal = normalize(wn4.xyz);
  out.barycentric = in.barycentric;
  out.uv          = in.uv;

  // Gouraud (req. 8): full lighting per vertex, GPU interpolates across face
  if u.render_mode == 0u {
    out.gouraudColor = blinnPhong(out.worldNormal, out.worldPos, u.objectColor);
  } else {
    out.gouraudColor = vec3<f32>(0.0);
  }

  return out;
}

// ── Fragment shader ───────────────────────────────────────────────────────────
@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
  let N = normalize(in.worldNormal);

  var baseColor = u.objectColor;
  if u.use_texture == 1u {
    baseColor = baseColor * textureSample(tex_img, tex_samp, in.uv).rgb;
  }

  var color: vec3<f32>;

  switch u.render_mode {

    // 0 — Gouraud (req. 8): interpolated per-vertex colour
    case 0u: {
      color = in.gouraudColor;
      if u.use_texture == 1u {
        color = color * textureSample(tex_img, tex_samp, in.uv).rgb;
      }
    }

    // 1 — Phong / Blinn-Phong (req. 8): per-fragment lighting
    case 1u: {
      color = blinnPhong(N, in.worldPos, baseColor);
    }

    // 2 — Normal buffer (req. 6): world-space normals as RGB, remapped [-1,1]->[0,1]
    case 2u: {
      color = N * 0.5 + vec3<f32>(0.5);
    }

    // 3 — Wireframe (req. 11): barycentric edge detection + z-buffer hidden surface removal
    case 3u: {
      let edge = min(in.barycentric.x, min(in.barycentric.y, in.barycentric.z));
      let wire = 1.0 - smoothstep(0.0, 0.018, edge);
      color = mix(vec3<f32>(0.07, 0.08, 0.13), vec3<f32>(0.18, 0.85, 0.45), wire);
    }

    // 4 — Texture x Phong (req. 10): spherical UV coords mapped onto object
    default: {
      let tc = textureSample(tex_img, tex_samp, in.uv).rgb;
      color = blinnPhong(N, in.worldPos, tc);
    }
  }

  // Selection tint
  if u.is_selected == 1u {
    color = color + vec3<f32>(0.08, 0.08, 0.0);
  }

  return vec4<f32>(color, 1.0);
}
`;