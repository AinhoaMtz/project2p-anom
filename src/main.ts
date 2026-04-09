// =============================================================================
// 2nd Midterm: Triangle mesh pipeline with OBJ loading, arcball, shading modes
//
// render_mode values:
//   0  Gouraud    per-vertex lighting                    (req. 8)
//   1  Phong      per-fragment Blinn-Phong               (req. 8)
//   2  Normals    world-space normals as RGB             (req. 6)
//   3  Wireframe  barycentric edges + z-buffer           (req. 11)
//   4  Texture    spherical-UV texture x Phong           (req. 10)
// =============================================================================

import "./style.css";
import { mat4, vec3, type Vec3, type Vec4, type Mat4 } from "./math";
import { SHADER_SRC } from "./shader.wgsl";

interface ParsedMesh {
  positions:     Float32Array;   // vertexCount * 3
  normals:       Float32Array;   // vertexCount * 3  (averaged vertex normals)
  uvs:           Float32Array;   // vertexCount * 2
  indices:       Uint32Array;    // triangleCount * 3
  faceNormals:   Float32Array;   // triangleCount * 3
  vertexCount:   number;
  triangleCount: number;
}

function parseOBJ(src: string): ParsedMesh { // Requirement 1: parse OBJ file with v, vt, f records; fan-triangulate polygons
  const positions: number[][] = [];
  const texCoords: number[][] = [];
  const faces: [number, number | null][][] = [];

  for (const raw of src.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(/\s+/);

    if (parts[0] === "v") {
      positions.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
    } else if (parts[0] === "vt") {
      texCoords.push([parseFloat(parts[1]), parseFloat(parts[2])]);
    } else if (parts[0] === "f") {
      // Fan-triangulate polygons: f v0 v1 v2 v3 ... -> triangles
      const verts: [number, number | null][] = parts.slice(1).map(tok => {
        const segs = tok.split("/");
        const vi = parseInt(segs[0]) - 1;
        const ti = (segs[1] && segs[1] !== "") ? parseInt(segs[1]) - 1 : null;
        return [vi, ti];
      });
      for (let i = 1; i + 1 < verts.length; i++) {
        faces.push([verts[0], verts[i], verts[i + 1]]);
      }
    }
  }

  const vCount   = positions.length; // Requirement 2: build indexed vertex buffer with unique positions, averaged normals, UVs; also build separate face normal buffer
  const tCount   = faces.length; 
  const hasUV    = texCoords.length > 0; // Requirement 10: if no vt records, generate spherical UVs from vertex normals

  const posArr  = new Float32Array(vCount * 3); 
  const normArr = new Float32Array(vCount * 3);   // accumulated, then normalised
  const uvArr   = new Float32Array(vCount * 2); 
  const idxArr  = new Uint32Array(tCount * 3); 
  const fNorms  = new Float32Array(tCount * 3); 

  // Fill position array
  for (let i = 0; i < vCount; i++) {
    posArr[i * 3]     = positions[i][0];
    posArr[i * 3 + 1] = positions[i][1];
    posArr[i * 3 + 2] = positions[i][2];
  }

  // Requirement 3: per-face normal = normalise(cross(e1, e2))
  //               vertex normal   = average of adjacent face normals
  for (let t = 0; t < tCount; t++) {
    const [[i0, t0], [i1, t1], [i2, t2]] = faces[t];

    const p0 = positions[i0] as Vec3; 
    const p1 = positions[i1] as Vec3; 
    const p2 = positions[i2] as Vec3; 

    const faceN = vec3.normalize(vec3.cross(vec3.sub(p1, p0), vec3.sub(p2, p0))); 
    fNorms[t * 3]     = faceN[0]; 
    fNorms[t * 3 + 1] = faceN[1]; 
    fNorms[t * 3 + 2] = faceN[2];

    // Accumulate into vertex normals
    for (const vi of [i0, i1, i2]) {
      normArr[vi * 3]     += faceN[0];
      normArr[vi * 3 + 1] += faceN[1];
      normArr[vi * 3 + 2] += faceN[2];
    }

    idxArr[t * 3]     = i0;
    idxArr[t * 3 + 1] = i1;
    idxArr[t * 3 + 2] = i2;

    // UV from OBJ file
    if (hasUV) {
      for (const [vi, ti] of [[i0, t0], [i1, t1], [i2, t2]] as [number, number | null][]) {
        if (ti !== null && uvArr[vi * 2] === 0 && uvArr[vi * 2 + 1] === 0) {
          uvArr[vi * 2]     = texCoords[ti][0];
          uvArr[vi * 2 + 1] = 1 - texCoords[ti][1]; // flip V for WebGPU convention
        }
      }
    }
  }

  // Normalise averaged vertex normals
  for (let i = 0; i < vCount; i++) { // Requirement 3 normalisation step
    const len = Math.hypot(normArr[i * 3], normArr[i * 3 + 1], normArr[i * 3 + 2]) || 1;
    normArr[i * 3]     /= len;
    normArr[i * 3 + 1] /= len;
    normArr[i * 3 + 2] /= len;
  }

  // Requirement 10: spherical UV parameterisation as fallback (no vt in OBJ)
  if (!hasUV) {
    for (let i = 0; i < vCount; i++) {
      const nx = normArr[i * 3];
      const ny = normArr[i * 3 + 1];
      const nz = normArr[i * 3 + 2];
      uvArr[i * 2]     = 0.5 + Math.atan2(nz, nx) / (2 * Math.PI);
      uvArr[i * 2 + 1] = 0.5 - Math.asin(Math.max(-1, Math.min(1, ny))) / Math.PI;
    }
  }

  return { 
    positions: posArr, normals: normArr, uvs: uvArr,
    indices: idxArr,   faceNormals: fNorms,
    vertexCount: vCount, triangleCount: tCount,
  };
}

// Build interleaved vertex buffer: [pos3, norm3, uv2]  8 floats per vertex
function buildInterleavedVB(mesh: ParsedMesh): { vertexData: Float32Array; indexData: Uint32Array } {
  const vd = new Float32Array(mesh.vertexCount * 8);
  for (let i = 0; i < mesh.vertexCount; i++) {
    vd[i * 8]     = mesh.positions[i * 3];
    vd[i * 8 + 1] = mesh.positions[i * 3 + 1];
    vd[i * 8 + 2] = mesh.positions[i * 3 + 2];
    vd[i * 8 + 3] = mesh.normals[i * 3];
    vd[i * 8 + 4] = mesh.normals[i * 3 + 1];
    vd[i * 8 + 5] = mesh.normals[i * 3 + 2];
    vd[i * 8 + 6] = mesh.uvs[i * 2];
    vd[i * 8 + 7] = mesh.uvs[i * 2 + 1];
  }
  return { vertexData: vd, indexData: mesh.indices };
}

// Compute bounding sphere center + radius (used for auto-centering OBJ models)
function computeBounds(mesh: ParsedMesh): { center: Vec3; radius: number } {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < mesh.vertexCount; i++) { // Requirement 2: compute bounding sphere for centering the model in the scene
    const x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], z = mesh.positions[i * 3 + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2; // center of bounding box as approximation for bounding sphere center
  let radius = 0;
  for (let i = 0; i < mesh.vertexCount; i++) {
    const dx = mesh.positions[i * 3] - cx;
    const dy = mesh.positions[i * 3 + 1] - cy;
    const dz = mesh.positions[i * 3 + 2] - cz;
    const d  = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > radius) radius = d;
  }
  return { center: [cx, cy, cz], radius };
}

// =============================================================================
// Requirement 5: Barycentric coordinates
// =============================================================================
function expandWithBarycentrics(vd: Float32Array, id: Uint32Array): Float32Array { 
  // Input:  vd = 8 floats/vertex  [pos3 norm3 uv2]
  // Output: expanded = 11 floats/vertex [pos3 norm3 bary3 uv2]
  const triCount = id.length / 3;
  const out = new Float32Array(triCount * 3 * 11);
  const bary = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  for (let t = 0; t < triCount; t++) {
    for (let c = 0; c < 3; c++) {
      const vi  = id[t * 3 + c];
      const dst = (t * 3 + c) * 11;
      out[dst]     = vd[vi * 8];     // pos
      out[dst + 1] = vd[vi * 8 + 1];
      out[dst + 2] = vd[vi * 8 + 2];
      out[dst + 3] = vd[vi * 8 + 3]; // normal
      out[dst + 4] = vd[vi * 8 + 4];
      out[dst + 5] = vd[vi * 8 + 5];
      out[dst + 6] = bary[c][0];     // barycentric
      out[dst + 7] = bary[c][1];
      out[dst + 8] = bary[c][2];
      out[dst + 9]  = vd[vi * 8 + 6]; // uv
      out[dst + 10] = vd[vi * 8 + 7];
    }
  }
  return out;
}

// =============================================================================
// Quaternion helpers  (for Arcball rotation, Requirement 4)
// =============================================================================
function quatIdentity(): Vec4 { return [0, 0, 0, 1]; }

function quatMultiply(a: Vec4, b: Vec4): Vec4 {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function quatNormalize(q: Vec4): Vec4 { // normalise quaternion to avoid accumulating numerical drift during repeated multiplications
  const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

// Map 2D NDC point to sphere surface (for arcball)
function projectToSphere(nx: number, ny: number): Vec3 {
  const d2 = nx * nx + ny * ny;
  if (d2 <= 1) return [nx, ny, Math.sqrt(1 - d2)];
  const d = Math.sqrt(d2);
  return [nx / d, ny / d, 0];
}

function arcballQuat(start: Vec3, end: Vec3): Vec4 { // Compute quaternion representing rotation from start to end on the arcball sphere 
  const dot = Math.min(1, vec3.dot(start, end));
  const angle = Math.acos(dot);
  if (angle < 1e-6) return quatIdentity();

  const axis = vec3.cross(start, end);
  const axisLen = vec3.length(axis);
  if (axisLen < 1e-10) return quatIdentity();

  const halfSin = Math.sin(angle * 0.5) / axisLen;
  return quatNormalize([axis[0] * halfSin, axis[1] * halfSin, axis[2] * halfSin, Math.cos(angle * 0.5)]);
}

// =============================================================================
// Requirement 4: ArcballController
// Two modes depending on whether an object is selected:
//   - No selection: dragging orbits the CAMERA around the scene origin
//   - Object selected: dragging rotates the OBJECT using arcball quaternion
// =============================================================================
class ArcballController { // Requirement 4: implement an arcball controller for intuitive mouse-driven rotation of the object and camera; also handle zooming with the scroll wheel
  canvas: HTMLCanvasElement;

  // Object rotation (quaternion)
  rotation: Vec4 = quatIdentity();
  dragRotation: Vec4 = quatIdentity();
  dragStart: Vec3 | null = null;

  // Camera orbit parameters
  camAzimuth  = 0;
  camElevation = 0.3;
  camDragging  = false;
  camDragLastX = 0;
  camDragLastY = 0;
  private _distance = 9;

  objectSelected = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this._bindEvents();
  }

  // Save / load rotation so each object keeps its own orientation
  saveRotation(): Vec4 {
    this._commitDrag();
    return [...this.rotation] as Vec4;
  }
  loadRotation(q: Vec4): void {
    this.rotation = [...q] as Vec4;
    this.dragRotation = quatIdentity();
    this.dragStart = null;
  }

  getObjectRotationMatrix(): Mat4 {
    const q = quatNormalize(quatMultiply(this.dragRotation, this.rotation));
    return mat4.fromQuat(q);
  }

  get distance(): number { return this._distance; }

  // View matrix: camera orbits around the scene target
  getViewMatrix(target: Vec3): Mat4 {
    const eye = this._eyePos(target);
    return mat4.lookAt(eye, target, [0, 1, 0]);
  }
  getCamPos(target: Vec3): Vec3 { return this._eyePos(target); }

  private _eyePos(target: Vec3): Vec3 {
    const cosEl = Math.cos(this.camElevation);
    const sinEl = Math.sin(this.camElevation);
    const cosAz = Math.cos(this.camAzimuth);
    const sinAz = Math.sin(this.camAzimuth);
    return [
      target[0] + this._distance * cosEl * sinAz,
      target[1] + this._distance * sinEl,
      target[2] + this._distance * cosEl * cosAz,
    ];
  }

  private _commitDrag(): void {
    if (this.dragStart) {
      this.rotation = quatNormalize(quatMultiply(this.dragRotation, this.rotation));
      this.dragRotation = quatIdentity();
      this.dragStart = null;
    }
  }

  private _toNDC(clientX: number, clientY: number): [number, number] {
    const rect = this.canvas.getBoundingClientRect();
    return [
      (clientX - rect.left) / rect.width  *  2 - 1,
      ((clientY - rect.top)  / rect.height * -2 + 1),
    ];
  }

  private _bindEvents(): void { 
    this.canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      const [nx, ny] = this._toNDC(e.clientX, e.clientY);
      if (this.objectSelected) {
        this.dragStart    = projectToSphere(nx, ny);
        this.dragRotation = quatIdentity();
      } else {
        this.camDragging  = true;
        this.camDragLastX = nx;
        this.camDragLastY = ny;
      }
    });

    this.canvas.addEventListener("mousemove", (e) => { 
      const [nx, ny] = this._toNDC(e.clientX, e.clientY);
      if (this.objectSelected && this.dragStart) {
        const cur = projectToSphere(nx, ny);
        this.dragRotation = arcballQuat(this.dragStart, cur);
      } else if (!this.objectSelected && this.camDragging) {
        const dx = nx - this.camDragLastX;
        const dy = ny - this.camDragLastY;
        this.camAzimuth   += dx * Math.PI;
        this.camElevation  = Math.max(
          -Math.PI / 2 + 0.01,
          Math.min(Math.PI / 2 - 0.01, this.camElevation + dy * Math.PI)
        );
        this.camDragLastX = nx;
        this.camDragLastY = ny;
      }
    });

    const stopDrag = () => {
      if (this.objectSelected && this.dragStart) {
        this.rotation = quatNormalize(quatMultiply(this.dragRotation, this.rotation));
        this.dragRotation = quatIdentity();
        this.dragStart = null;
      } else {
        this.camDragging = false;
      }
    };

    this.canvas.addEventListener("mouseup",    stopDrag);
    this.canvas.addEventListener("mouseleave", stopDrag);

    // Requirement 9: scroll wheel zooms (changes camera distance)
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this._distance *= 1 + e.deltaY * 0.001;
      this._distance = Math.max(0.5, this._distance);
    }, { passive: false });
  }
}

if (!navigator.gpu) throw new Error("WebGPU not supported in this browser.");

const canvas = document.querySelector<HTMLCanvasElement>("#gfx-main");
if (!canvas) throw new Error("Canvas element #gfx-main not found.");

const adapter = await navigator.gpu.requestAdapter();
if (!adapter)  throw new Error("No WebGPU adapter found.");

const device  = await adapter.requestDevice();
const context = canvas.getContext("webgpu")!;
const format  = navigator.gpu.getPreferredCanvasFormat();

// Depth texture (Requirement 11 hidden-surface removal, Requirement 9 z-buffer)
let depthTexture: GPUTexture | null = null;

function configureCanvas(): void { // Requirement 9: handle window resizing by reconfiguring the canvas context and recreating the depth texture with the new size
  canvas.width  = Math.max(1, Math.floor(window.innerWidth  * devicePixelRatio));
  canvas.height = Math.max(1, Math.floor(window.innerHeight * devicePixelRatio));
  context.configure({ device, format, alphaMode: "premultiplied" });
  depthTexture?.destroy();
  depthTexture = device.createTexture({
    size:  [canvas.width, canvas.height],
    format: "depth24plus",
    usage:  GPUTextureUsage.RENDER_ATTACHMENT,
  });
}
configureCanvas();
window.addEventListener("resize", configureCanvas);

// =============================================================================
// Render pipeline
// Vertex layout: [pos:float32x3, norm:float32x3, bary:float32x3, uv:float32x2]
//                 offsets: 0, 12, 24, 36   stride: 44 bytes
// =============================================================================
const UNIFORM_BYTES = 352; // must match struct Uniforms size (padded to 16)

const shaderModule = device.createShaderModule({ label: "pipeline", code: SHADER_SRC }); // Requirement 7: shader module with vertex and fragment shaders implementing Gouraud, Phong, normals, wireframe and textured rendering modes

const bindGroupLayout = device.createBindGroupLayout({ // Requirement 7: bind group layout with uniform buffer, texture and sampler bindings
  entries: [
    { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
    { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler:  { type: "filtering" } },
    { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture:  { sampleType: "float" } },
  ],
});

const pipeline = device.createRenderPipeline({ // Requirement 7: render pipeline with vertex buffer, uniform buffer, texture and sampler bind groups; also depth testing for hidden-surface removal (Requirement 11)
  layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
  vertex: {
    module:     shaderModule,
    entryPoint: "vs_main",
    buffers: [{
      arrayStride: 44,
      attributes: [
        { shaderLocation: 0, offset:  0, format: "float32x3" }, // position
        { shaderLocation: 1, offset: 12, format: "float32x3" }, // normal
        { shaderLocation: 2, offset: 24, format: "float32x3" }, // barycentric
        { shaderLocation: 3, offset: 36, format: "float32x2" }, // uv
      ],
    }],
  },
  fragment: {
    module:     shaderModule,
    entryPoint: "fs_main",
    targets: [{ format }],
  },
  primitive:    { topology: "triangle-list", cullMode: "back" },
  depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
});

const sampler = device.createSampler({ // Requirement 10: sampler for texture filtering and addressing modes
  magFilter: "linear", minFilter: "linear",
  addressModeU: "repeat", addressModeV: "repeat",
});

function createWhiteTexture(): GPUTexture { 
  const tex = device.createTexture({
    size: [1, 1], format: "rgba8unorm",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  device.queue.writeTexture({ texture: tex }, new Uint8Array([255, 255, 255, 255]), { bytesPerRow: 4 }, [1, 1]);
  return tex;
}

function uploadVertexBuffer(data: Float32Array): GPUBuffer { // Requirement 2: upload vertex buffer to GPU; also used for expanded buffer with barycentrics (Requirement 5)
  const buf = device.createBuffer({ size: data.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(buf, 0, data.buffer);
  return buf;
}

interface Transform { tx: number; ty: number; tz: number; rx: number; ry: number; rz: number; sx: number; sy: number; sz: number; }
interface Material  { ambient: number; diffuse: number; specular: number; shininess: number; color: string; }

function defaultTransform(): Transform { return { tx:0,ty:0,tz:0, rx:0,ry:0,rz:0, sx:1,sy:1,sz:1 }; }
function defaultMaterial(): Material   { return { ambient:0.12, diffuse:0.75, specular:0.55, shininess:48, color:"#4a9eff" }; }

function hexToRgb(hex: string): Vec3 { 
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

let nextId = 0;

class SceneObject { 
  id           = nextId++;
  label:         string;
  vertexBuffer:  GPUBuffer;
  drawCount:     number;
  uniformBuf:    GPUBuffer;
  texture:       GPUTexture;
  bindGroup:     GPUBindGroup;
  useTexture     = 0;
  transform:     Transform;
  material:      Material;
  savedRotation: Vec4 = quatIdentity();

  // Typed views into the uniform ArrayBuffer
  private _uab  = new ArrayBuffer(UNIFORM_BYTES);
  private _uf32 = new Float32Array(this._uab);
  private _uu32 = new Uint32Array(this._uab);

  constructor(label: string, vb: GPUBuffer, drawCount: number) {
    this.label        = label;
    this.vertexBuffer = vb;
    this.drawCount    = drawCount;
    this.transform    = defaultTransform();
    this.material     = defaultMaterial();
    this.texture      = createWhiteTexture();
    this.uniformBuf   = device.createBuffer({ size: UNIFORM_BYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.bindGroup    = this._makeBindGroup();
  }

  private _makeBindGroup(): GPUBindGroup {
    return device.createBindGroup({
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: this.uniformBuf } },
        { binding: 1, resource: sampler },
        { binding: 2, resource: this.texture.createView() },
      ],
    });
  }

  setTexture(tex: GPUTexture): void {
    this.texture.destroy();
    this.texture    = tex;
    this.useTexture = 1;
    this.bindGroup  = this._makeBindGroup();
  }

  worldPos(): Vec3 { return [this.transform.tx, this.transform.ty, this.transform.tz]; }

  // Build model matrix from transform + external rotation matrix (arcball)
  buildModel(rotationMat: Mat4): Mat4 {
    const { tx, ty, tz, rx, ry, rz, sx, sy, sz } = this.transform;
    const T = mat4.translation(tx, ty, tz);
    const S = mat4.scaling(sx, sy, sz);
    const R = mat4.multiply(
      mat4.rotationZ(rz),
      mat4.multiply(mat4.rotationY(ry),
        mat4.multiply(mat4.rotationX(rx), rotationMat))
    );
    return mat4.multiply(T, mat4.multiply(R, S));
  }

  // Upload all uniform data for this draw call
  uploadUniforms(
    rotMat:      Mat4,
    viewMat:     Mat4,
    projMat:     Mat4,
    lightPos:    Vec3,
    lightColor:  Vec3,
    camPos:      Vec3,
    renderMode:  number,
    time:        number,
    isSelected:  boolean,
  ): void {
    const model   = this.buildModel(rotMat);
    const normMat = mat4.normalMatrix(model);
    const mvp     = mat4.multiply(projMat, mat4.multiply(viewMat, model));

    const [lr, lg, lb] = lightColor;
    const mat           = this.material;
    const [cr, cg, cb] = hexToRgb(mat.color);

    const f = this._uf32;
    const u = this._uu32;

    f.set(mvp,     0);   // mat4 @ offset  0
    f.set(model,  16);   // mat4 @ offset 16
    f.set(normMat,32);   // mat4 @ offset 32
    f.set(viewMat,48);   // mat4 @ offset 48

    f[64] = lightPos[0]; f[65] = lightPos[1]; f[66] = lightPos[2]; f[67] = 0;
    f[68] = lr;          f[69] = lg;          f[70] = lb;          f[71] = 0;
    f[72] = mat.ambient; f[73] = mat.diffuse;
    f[74] = mat.specular;f[75] = mat.shininess;
    f[76] = camPos[0];   f[77] = camPos[1];   f[78] = camPos[2];
    u[79] = renderMode;
    f[80] = cr;          f[81] = cg;          f[82] = cb;
    u[83] = this.useTexture;
    f[84] = time;
    u[85] = isSelected ? 1 : 0;

    device.queue.writeBuffer(this.uniformBuf, 0, this._uab);
  }

  destroy(): void {
    this.vertexBuffer.destroy();
    this.uniformBuf.destroy();
    this.texture.destroy();
  }
}

// =============================================================================
// Procedural geometry generators
// =============================================================================

// UV sphere  (lat × lon subdivisions)
function generateSphere(latSegs = 64, lonSegs = 64): { vd: Float32Array; id: Uint32Array } {
  const verts: number[] = [];
  for (let lat = 0; lat <= latSegs; lat++) {
    const theta = Math.PI * lat / latSegs;
    const cosT  = Math.cos(theta), sinT = Math.sin(theta);
    for (let lon = 0; lon <= lonSegs; lon++) {
      const phi  = 2 * Math.PI * lon / lonSegs;
      const cosP = Math.cos(phi), sinP = Math.sin(phi);
      const x = sinT * cosP, y = cosT, z = sinT * sinP;
      verts.push(x, y, z, x, y, z, lon / lonSegs, lat / latSegs);
    }
  }
  const indices: number[] = [];
  for (let lat = 0; lat < latSegs; lat++) {
    for (let lon = 0; lon < lonSegs; lon++) {
      const a = lat * (lonSegs + 1) + lon;
      const b = a + 1;
      const c = a + (lonSegs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return { vd: new Float32Array(verts), id: new Uint32Array(indices) };
}

// Cube (6 faces, flat normals, correct UV per face)
function generateCube(): { vd: Float32Array; id: Uint32Array } {
  const faces = [
    { n: [0,0, 1], v: [[-1,-1,1,0,1],[1,-1,1,1,1],[1,1,1,1,0],[-1,1,1,0,0]] },
    { n: [0,0,-1], v: [[1,-1,-1,0,1],[-1,-1,-1,1,1],[-1,1,-1,1,0],[1,1,-1,0,0]] },
    { n: [-1,0,0], v: [[-1,-1,-1,0,1],[-1,-1,1,1,1],[-1,1,1,1,0],[-1,1,-1,0,0]] },
    { n: [1,0, 0], v: [[1,-1,1,0,1],[1,-1,-1,1,1],[1,1,-1,1,0],[1,1,1,0,0]] },
    { n: [0,1, 0], v: [[-1,1,1,0,1],[1,1,1,1,1],[1,1,-1,1,0],[-1,1,-1,0,0]] },
    { n: [0,-1,0], v: [[-1,-1,-1,0,1],[1,-1,-1,1,1],[1,-1,1,1,0],[-1,-1,1,0,0]] },
  ];
  const verts: number[] = [];
  const idx: number[] = [];
  let base = 0;
  for (const face of faces) {
    for (const v of face.v) verts.push(v[0], v[1], v[2], ...face.n, v[3], v[4]);
    idx.push(base, base+1, base+2, base, base+2, base+3);
    base += 4;
  }
  return { vd: new Float32Array(verts), id: new Uint32Array(idx) };
}

// Create a SceneObject from procedural [pos3,norm3,uv2] + index buffer
function makeObject(label: string, vd: Float32Array, id: Uint32Array): SceneObject {
  const expanded = expandWithBarycentrics(vd, id);
  return new SceneObject(label, uploadVertexBuffer(expanded), id.length);
}

// Create a SceneObject from a parsed OBJ file, centered at origin
async function makeObjectFromOBJ(label: string, src: string): Promise<SceneObject> {
  const mesh             = parseOBJ(src);
  const { vertexData, indexData } = buildInterleavedVB(mesh);
  const expanded         = expandWithBarycentrics(vertexData, indexData);
  const obj              = new SceneObject(label, uploadVertexBuffer(expanded), indexData.length);

  // Requirement 2: center object so it fits in the viewing frustum
  const { center } = computeBounds(mesh);
  obj.transform.tx = -center[0];
  obj.transform.ty = -center[1];
  obj.transform.tz = -center[2];

  return obj;
}

// =============================================================================
// Scene state
// =============================================================================
const objects: SceneObject[] = [];
let selectedIndex = -1;

const arcball = new ArcballController(canvas);
arcball.objectSelected = false;

function getTarget(): Vec3 {
  return (selectedIndex >= 0 && objects[selectedIndex])
    ? objects[selectedIndex].worldPos()
    : [0, 0, 0];
}

// Select or deselect an object; preserves per-object arcball rotation
function selectObject(i: number): void {
  if (selectedIndex >= 0 && objects[selectedIndex]) {
    objects[selectedIndex].savedRotation = arcball.saveRotation();
  }
  selectedIndex = i;
  if (i >= 0 && objects[i]) {
    arcball.objectSelected = true;
    arcball.loadRotation(objects[i].savedRotation);
  } else {
    arcball.objectSelected = false;
  }
  refreshObjectList();
  refreshInspector();
}
 
function addObject(obj: SceneObject): void { 
  objects.push(obj); 
  selectObject(objects.length - 1);
}

function removeSelected(): void { // Requirement 3: remove selected object from scene
  if (selectedIndex < 0 || objects.length === 0) return;
  objects[selectedIndex].savedRotation = arcball.saveRotation();
  objects[selectedIndex].destroy();
  objects.splice(selectedIndex, 1);
  selectObject(objects.length === 0 ? -1 : Math.max(0, selectedIndex - 1));
}

const globalState = { renderMode: 1, lightColor: "#ffffff" }; 

// Light position: slightly above + behind the camera (moves with camera)
const LIGHT_OFFSET: Vec3 = [3, 6, 7];

// =============================================================================
// GUI  -- single right panel
// =============================================================================
function sliderRow(id: string, label: string, min: number, max: number, step: number, val: number): string {
  const display = Number.isInteger(val) ? String(val) : val.toFixed(2);
  return `<div class="slider-row">
    <span class="slider-label">${label}</span>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">
    <span class="slider-val" id="${id}-val">${display}</span>
  </div>`;
}

const MODE_DESCRIPTIONS: Record<number, string> = {
  0: "Gouraud (req.8): lighting computed per vertex, colour interpolated across face.",
  1: "Phong (req.8): Blinn-Phong lighting computed per fragment using interpolated normals.",
  2: "Normal buffer (req.6): world-space normals encoded as RGB — R=X  G=Y  B=Z.",
  3: "Wireframe (req.11): edge detection via barycentric coords. Z-buffer removes hidden surfaces.",
  4: "Texture (req.10): spherical UV parameterisation mapped onto object, multiplied by Phong.",
};

const gui = document.createElement("div");
gui.id = "gui";
gui.innerHTML = `
<div class="gui-panel" id="panel-right">

  <div class="gui-title">Object-Order Pipeline</div>

  <!-- ── Add / Load ── -->
  <div class="gui-section">
    <div class="gui-label">Add Geometry</div>
    <div class="btn-row">
      <button id="add-sphere">Sphere</button>
      <button id="add-cube">Cube</button>
    </div>
    <div class="gui-label" style="margin-top:6px">Load OBJ (req. 1)</div>
    <input type="file" id="obj-upload" accept=".obj" class="file-input">
  </div>

  <!-- ── Scene object list ── -->
  <div class="gui-section">
    <div class="gui-label">Scene Objects</div>
    <div id="object-list"></div>
    <div class="btn-row" style="margin-top:5px">
      <button id="btn-deselect">Deselect</button>
      <button id="btn-remove">Remove</button>
    </div>
    <div class="gui-hint" style="text-align:left;padding-top:6px">
      No selection: drag orbits camera &nbsp;|&nbsp; Selected: drag rotates object (req.4) &nbsp;|&nbsp; Scroll: zoom (req.9)
    </div>
  </div>

  <!-- ── Render modes — only required ones ── -->
  <div class="gui-section">
    <div class="gui-label">Render Mode</div>
    <div class="btn-row">
      <button class="mode-btn" data-id="0">Gouraud</button>
      <button class="mode-btn active" data-id="1">Phong</button>
      <button class="mode-btn" data-id="2">Normals</button>
    </div>
    <div class="btn-row">
      <button class="mode-btn" data-id="3">Wireframe</button>
      <button class="mode-btn" data-id="4">Texture</button>
    </div>
    <div class="mode-desc" id="mode-desc"></div>
  </div>

  <!-- ── Light ── -->
  <div class="gui-section">
    <div class="gui-label">Light Color</div>
    <div class="color-row">
      <span>Light</span>
      <input type="color" id="g-lightColor" value="#ffffff">
    </div>
  </div>

  <!-- ── Selected object inspector ── -->
  <div class="gui-section" id="inspector">
    <div class="inspector-title" id="inspector-title">No selection</div>

    <div class="gui-label" style="margin-top:8px">Material</div>
    ${sliderRow("mt-ambient",  "Ambient (Ka)",  0,   1,   0.01, 0.12)}
    ${sliderRow("mt-diffuse",  "Diffuse (Kd)",  0,   1,   0.01, 0.75)}
    ${sliderRow("mt-specular", "Specular (Ks)", 0,   1,   0.01, 0.55)}
    ${sliderRow("mt-shine",    "Shininess (n)", 1,   256, 1,    48  )}
    <div class="color-row" style="margin-top:4px">
      <span>Object color</span>
      <input type="color" id="mt-color" value="#4a9eff">
    </div>

    <div class="gui-label" style="margin-top:8px">Texture (req. 10 — spherical UV)</div>
    <input type="file" id="tex-upload" accept="image/*" class="file-input">
    <label class="checkbox-row">
      <input type="checkbox" id="use-texture"> Use texture
    </label>
  </div>

</div>
`;
document.body.appendChild(gui);

// ---- GUI helpers ----
function setSlider(id: string, val: number): void {
  const el   = document.getElementById(id) as HTMLInputElement | null;
  const disp = document.getElementById(`${id}-val`);
  if (!el) return;
  el.value = String(val);
  if (disp) disp.textContent = Number.isInteger(val) ? String(val) : val.toFixed(2);
}

function refreshObjectList(): void {
  const list = document.getElementById("object-list")!;
  list.innerHTML = "";
  objects.forEach((obj, i) => {
    const btn = document.createElement("button");
    btn.className   = "obj-list-btn" + (i === selectedIndex ? " active" : "");
    btn.textContent = `${i + 1}. ${obj.label}`;
    btn.addEventListener("click", () => selectObject(i === selectedIndex ? -1 : i));
    list.appendChild(btn);
  });
}

function refreshInspector(): void {
  const title = document.getElementById("inspector-title")!;
  if (selectedIndex < 0 || !objects[selectedIndex]) {
    title.textContent = "No selection — camera orbit mode";
    return;
  }
  const obj = objects[selectedIndex];
  title.textContent = `Selected: ${obj.label}`;
  const m = obj.material;
  setSlider("mt-ambient",  m.ambient);
  setSlider("mt-diffuse",  m.diffuse);
  setSlider("mt-specular", m.specular);
  setSlider("mt-shine",    m.shininess);
  (document.getElementById("mt-color")    as HTMLInputElement).value   = m.color;
  (document.getElementById("use-texture") as HTMLInputElement).checked = obj.useTexture === 1;
}

function updateModeDesc(): void {
  document.getElementById("mode-desc")!.textContent = MODE_DESCRIPTIONS[globalState.renderMode];
}
updateModeDesc();

// ---- Wire up events ----

document.querySelectorAll<HTMLButtonElement>(".mode-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    globalState.renderMode = Number(btn.dataset.id);
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    updateModeDesc();
  });
});

document.getElementById("add-sphere")!.addEventListener("click", () => {
  const { vd, id } = generateSphere(64, 64);
  addObject(makeObject("Sphere", vd, id));
});
document.getElementById("add-cube")!.addEventListener("click", () => {
  const { vd, id } = generateCube();
  addObject(makeObject("Cube", vd, id));
});

document.getElementById("obj-upload")!.addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  addObject(await makeObjectFromOBJ(file.name.replace(".obj", ""), await file.text()));
});

document.getElementById("btn-remove")!.addEventListener("click",   removeSelected);
document.getElementById("btn-deselect")!.addEventListener("click", () => selectObject(-1));

document.getElementById("g-lightColor")!.addEventListener("input", (e) => {
  globalState.lightColor = (e.target as HTMLInputElement).value;
});

function bindSlider(id: string, apply: (obj: SceneObject, val: number) => void): void {
  const el   = document.getElementById(id) as HTMLInputElement | null;
  const disp = document.getElementById(`${id}-val`);
  el?.addEventListener("input", () => {
    const val = parseFloat(el.value);
    if (disp) disp.textContent = Number.isInteger(val) ? String(val) : val.toFixed(2);
    if (selectedIndex >= 0 && objects[selectedIndex]) apply(objects[selectedIndex], val);
  });
}

bindSlider("mt-ambient",  (o, v) => o.material.ambient   = v);
bindSlider("mt-diffuse",  (o, v) => o.material.diffuse   = v);
bindSlider("mt-specular", (o, v) => o.material.specular  = v);
bindSlider("mt-shine",    (o, v) => o.material.shininess = v);

document.getElementById("mt-color")!.addEventListener("input", (e) => {
  if (selectedIndex >= 0 && objects[selectedIndex])
    objects[selectedIndex].material.color = (e.target as HTMLInputElement).value;
});

document.getElementById("tex-upload")!.addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file || selectedIndex < 0 || !objects[selectedIndex]) return;
  const bitmap = await createImageBitmap(file, { colorSpaceConversion: "none" });
  const tex = device.createTexture({
    size:   [bitmap.width, bitmap.height],
    format: "rgba8unorm",
    usage:  GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  device.queue.copyExternalImageToTexture({ source: bitmap }, { texture: tex }, [bitmap.width, bitmap.height]);
  objects[selectedIndex].setTexture(tex);
  (document.getElementById("use-texture") as HTMLInputElement).checked = true;
});

document.getElementById("use-texture")!.addEventListener("change", (e) => {
  if (selectedIndex >= 0 && objects[selectedIndex])
    objects[selectedIndex].useTexture = (e.target as HTMLInputElement).checked ? 1 : 0;
});

// =============================================================================
// Initial scene: one sphere + one cube, nothing selected
// =============================================================================
{
  const { vd, id } = generateSphere(64, 64);
  const s = makeObject("Sphere", vd, id);
  s.transform.tx = -2.5;
  objects.push(s);
}
{
  const { vd, id } = generateCube();
  const c = makeObject("Cube", vd, id);
  c.transform.tx = 2.5;
  objects.push(c);
}
selectedIndex = -1;
arcball.objectSelected = false;
refreshObjectList();
refreshInspector();

// =============================================================================
// Render loop
// =============================================================================
const startTime = performance.now();

function frame(ts: number): void {
  const time    = (ts - startTime) / 1000;
  const aspect  = canvas.width / canvas.height;
  const projMat = mat4.perspective(60 * Math.PI / 180, aspect, 0.05, 300);

  const lightColorRGB = hexToRgb(globalState.lightColor);
  const target        = getTarget();
  const viewMat       = arcball.getViewMatrix(target);
  const camPos        = arcball.getCamPos(target);

  const lightPos: Vec3 = [
    camPos[0] + LIGHT_OFFSET[0],
    camPos[1] + LIGHT_OFFSET[1],
    camPos[2] + LIGHT_OFFSET[2],
  ];

  const selRotMat = (selectedIndex >= 0 && objects[selectedIndex])
    ? arcball.getObjectRotationMatrix()
    : mat4.fromQuat(quatIdentity());

  const encoder = device.createCommandEncoder();
  const pass    = encoder.beginRenderPass({
    colorAttachments: [{
      view:       context.getCurrentTexture().createView(), 
      clearValue: {r: 0.1, g: 0.05, b: 0.15, a: 1,},
      loadOp:    "clear",
      storeOp:   "store",
    }],
    depthStencilAttachment: {
      view:            depthTexture!.createView(),
      depthClearValue: 1,
      depthLoadOp:     "clear",
      depthStoreOp:    "store",
    },
  });

  pass.setPipeline(pipeline);

  for (let i = 0; i < objects.length; i++) {
    const obj      = objects[i];
    const selected = i === selectedIndex;
    const rotMat   = selected ? selRotMat : mat4.fromQuat(obj.savedRotation);
    obj.uploadUniforms(rotMat, viewMat, projMat, lightPos, lightColorRGB, camPos,
                       globalState.renderMode, time, selected);
    pass.setBindGroup(0, obj.bindGroup);
    pass.setVertexBuffer(0, obj.vertexBuffer);
    pass.draw(obj.drawCount);
  }

  pass.end();
  device.queue.submit([encoder.finish()]);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);