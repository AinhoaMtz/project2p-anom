// =============================================================================
// math.ts  --  Minimal typed Vec3 / Mat4 library for WebGPU pipeline
// =============================================================================

export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];
export type Mat4 = Float32Array; // column-major, 16 elements

// -----------------------------------------------------------------------------
// vec3
// -----------------------------------------------------------------------------
export const vec3 = {
  add(a: Vec3, b: Vec3): Vec3 {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  },
  sub(a: Vec3, b: Vec3): Vec3 {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  },
  scale(a: Vec3, s: number): Vec3 {
    return [a[0] * s, a[1] * s, a[2] * s];
  },
  dot(a: Vec3, b: Vec3): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  },
  cross(a: Vec3, b: Vec3): Vec3 {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  },
  normalize(a: Vec3): Vec3 {
    const len = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / len, a[1] / len, a[2] / len];
  },
  length(a: Vec3): number {
    return Math.hypot(a[0], a[1], a[2]);
  },
};

// -----------------------------------------------------------------------------
// mat4  (column-major Float32Array, matches WebGPU / WGSL expectations)
// -----------------------------------------------------------------------------
export const mat4 = {

  identity(): Mat4 {
    const m = new Float32Array(16);
    m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
    return m;
  },

  // Standard column-major multiply: result = a * b
  multiply(a: Mat4, b: Mat4): Mat4 {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        out[col * 4 + row] =
          a[0 * 4 + row] * b[col * 4 + 0] +
          a[1 * 4 + row] * b[col * 4 + 1] +
          a[2 * 4 + row] * b[col * 4 + 2] +
          a[3 * 4 + row] * b[col * 4 + 3];
      }
    }
    return out;
  },

  transpose(m: Mat4): Mat4 {
    const out = new Float32Array(16);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        out[c * 4 + r] = m[r * 4 + c];
    return out;
  },

  invert(m: Mat4): Mat4 {
    // Full 4x4 inverse via cofactors
    const [
      n00, n01, n02, n03,
      n10, n11, n12, n13,
      n20, n21, n22, n23,
      n30, n31, n32, n33,
    ] = m;

    const b00 = n00 * n11 - n01 * n10;
    const b01 = n00 * n12 - n02 * n10;
    const b02 = n00 * n13 - n03 * n10;
    const b03 = n01 * n12 - n02 * n11;
    const b04 = n01 * n13 - n03 * n11;
    const b05 = n02 * n13 - n03 * n12;
    const b06 = n20 * n31 - n21 * n30;
    const b07 = n20 * n32 - n22 * n30;
    const b08 = n20 * n33 - n23 * n30;
    const b09 = n21 * n32 - n22 * n31;
    const b10 = n21 * n33 - n23 * n31;
    const b11 = n22 * n33 - n23 * n32;

    let det = b00 * b11 - b01 * b10 + b02 * b09
            + b03 * b08 - b04 * b07 + b05 * b06;

    if (!det) return mat4.identity();
    det = 1 / det;

    const out = new Float32Array(16);
    out[0]  = (n11 * b11 - n12 * b10 + n13 * b09) * det;
    out[1]  = (n12 * b08 - n10 * b11 - n13 * b07) * det; // was n02
    out[2]  = (n10 * b10 - n11 * b08 + n13 * b06) * det;
    out[3]  = (n11 * b07 - n10 * b09 - n12 * b06) * det;
    out[4]  = (n02 * b10 - n01 * b11 - n03 * b09) * det;
    out[5]  = (n00 * b11 - n02 * b08 + n03 * b07) * det;
    out[6]  = (n01 * b08 - n00 * b10 - n03 * b06) * det;
    out[7]  = (n00 * b09 - n01 * b07 + n02 * b06) * det;
    out[8]  = (n31 * b05 - n32 * b04 + n33 * b03) * det;
    out[9]  = (n32 * b02 - n30 * b05 - n33 * b01) * det;
    out[10] = (n30 * b04 - n31 * b02 + n33 * b00) * det;
    out[11] = (n31 * b01 - n30 * b03 - n32 * b00) * det;
    out[12] = (n22 * b04 - n21 * b05 - n23 * b03) * det;
    out[13] = (n20 * b05 - n22 * b02 + n23 * b01) * det;
    out[14] = (n21 * b02 - n20 * b04 - n23 * b00) * det;
    out[15] = (n20 * b03 - n21 * b01 + n22 * b00) * det;
    return out;
  },

  // Normal matrix = transpose(inverse(model))  -- used to transform normals
  normalMatrix(model: Mat4): Mat4 {
    return mat4.transpose(mat4.invert(model));
  },

  translation(tx: number, ty: number, tz: number): Mat4 {
    const m = mat4.identity();
    m[12] = tx; m[13] = ty; m[14] = tz;
    return m;
  },

  scaling(sx: number, sy: number, sz: number): Mat4 {
    const m = mat4.identity();
    m[0] = sx; m[5] = sy; m[10] = sz;
    return m;
  },

  rotationX(angle: number): Mat4 {
    const c = Math.cos(angle), s = Math.sin(angle);
    const m = mat4.identity();
    m[5] = c;  m[6]  = s;
    m[9] = -s; m[10] = c;
    return m;
  },

  rotationY(angle: number): Mat4 {
    const c = Math.cos(angle), s = Math.sin(angle);
    const m = mat4.identity();
    m[0]  = c; m[2]  = -s;
    m[8]  = s; m[10] =  c;
    return m;
  },

  rotationZ(angle: number): Mat4 {
    const c = Math.cos(angle), s = Math.sin(angle);
    const m = mat4.identity();
    m[0] = c; m[1]  = s;
    m[4] = -s; m[5] = c;
    return m;
  },

  // Perspective projection (right-handed, depth range 0..1 for WebGPU)
  perspective(fovY: number, aspect: number, near: number, far: number): Mat4 {
    const f = 1 / Math.tan(fovY / 2);
    const m = new Float32Array(16);
    m[0]  = f / aspect;
    m[5]  = f;
    m[10] = far / (near - far);       // maps to [0,1] depth range
    m[11] = -1;
    m[14] = (far * near) / (near - far);
    return m;
  },

  // View matrix: lookAt (right-handed)
  lookAt(eye: Vec3, center: Vec3, up: Vec3): Mat4 {
    const f = vec3.normalize(vec3.sub(eye, center)); // forward (points toward eye)
    const r = vec3.normalize(vec3.cross(up, f));     // right
    const u = vec3.cross(f, r);                      // recomputed up

    const m = new Float32Array(16);
    m[0]  = r[0]; m[4]  = r[1]; m[8]  = r[2];  m[12] = -vec3.dot(r, eye);
    m[1]  = u[0]; m[5]  = u[1]; m[9]  = u[2];  m[13] = -vec3.dot(u, eye);
    m[2]  = f[0]; m[6]  = f[1]; m[10] = f[2];  m[14] = -vec3.dot(f, eye);
    m[3]  = 0;    m[7]  = 0;    m[11] = 0;     m[15] = 1;
    return m;
  },

  // Convert a quaternion [x,y,z,w] to a rotation matrix
  fromQuat(q: Vec4): Mat4 {
    const [x, y, z, w] = q;
    const m = new Float32Array(16);
    m[0]  = 1 - 2 * (y * y + z * z);
    m[4]  = 2 * (x * y - z * w);
    m[8]  = 2 * (x * z + y * w);
    m[1]  = 2 * (x * y + z * w);
    m[5]  = 1 - 2 * (x * x + z * z);
    m[9]  = 2 * (y * z - x * w);
    m[2]  = 2 * (x * z - y * w);
    m[6]  = 2 * (y * z + x * w);
    m[10] = 1 - 2 * (x * x + y * y);
    m[15] = 1;
    return m;
  },
};