(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),e.crossOrigin===`use-credentials`?t.credentials=`include`:e.crossOrigin===`anonymous`?t.credentials=`omit`:t.credentials=`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e={add(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]},sub(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]},scale(e,t){return[e[0]*t,e[1]*t,e[2]*t]},dot(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]},cross(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]},normalize(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},length(e){return Math.hypot(e[0],e[1],e[2])}},t={identity(){let e=new Float32Array(16);return e[0]=1,e[5]=1,e[10]=1,e[15]=1,e},multiply(e,t){let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++)n[r*4+i]=e[0+i]*t[r*4+0]+e[4+i]*t[r*4+1]+e[8+i]*t[r*4+2]+e[12+i]*t[r*4+3];return n},transpose(e){let t=new Float32Array(16);for(let n=0;n<4;n++)for(let r=0;r<4;r++)t[r*4+n]=e[n*4+r];return t},invert(e){let[n,r,i,a,o,s,c,l,u,d,f,p,m,h,g,_]=e,v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;if(!A)return t.identity();A=1/A;let j=new Float32Array(16);return j[0]=(s*k-c*O+l*D)*A,j[1]=(c*E-o*k-l*T)*A,j[2]=(o*O-s*E+l*w)*A,j[3]=(s*T-o*D-c*w)*A,j[4]=(i*O-r*k-a*D)*A,j[5]=(n*k-i*E+a*T)*A,j[6]=(r*E-n*O-a*w)*A,j[7]=(n*D-r*T+i*w)*A,j[8]=(h*C-g*S+_*x)*A,j[9]=(g*b-m*C-_*y)*A,j[10]=(m*S-h*b+_*v)*A,j[11]=(h*y-m*x-g*v)*A,j[12]=(f*S-d*C-p*x)*A,j[13]=(u*C-f*b+p*y)*A,j[14]=(d*b-u*S-p*v)*A,j[15]=(u*x-d*y+f*v)*A,j},normalMatrix(e){return t.transpose(t.invert(e))},translation(e,n,r){let i=t.identity();return i[12]=e,i[13]=n,i[14]=r,i},scaling(e,n,r){let i=t.identity();return i[0]=e,i[5]=n,i[10]=r,i},rotationX(e){let n=Math.cos(e),r=Math.sin(e),i=t.identity();return i[5]=n,i[6]=r,i[9]=-r,i[10]=n,i},rotationY(e){let n=Math.cos(e),r=Math.sin(e),i=t.identity();return i[0]=n,i[2]=-r,i[8]=r,i[10]=n,i},rotationZ(e){let n=Math.cos(e),r=Math.sin(e),i=t.identity();return i[0]=n,i[1]=r,i[4]=-r,i[5]=n,i},perspective(e,t,n,r){let i=1/Math.tan(e/2),a=new Float32Array(16);return a[0]=i/t,a[5]=i,a[10]=r/(n-r),a[11]=-1,a[14]=r*n/(n-r),a},lookAt(t,n,r){let i=e.normalize(e.sub(t,n)),a=e.normalize(e.cross(r,i)),o=e.cross(i,a),s=new Float32Array(16);return s[0]=a[0],s[4]=a[1],s[8]=a[2],s[12]=-e.dot(a,t),s[1]=o[0],s[5]=o[1],s[9]=o[2],s[13]=-e.dot(o,t),s[2]=i[0],s[6]=i[1],s[10]=i[2],s[14]=-e.dot(i,t),s[3]=0,s[7]=0,s[11]=0,s[15]=1,s},fromQuat(e){let[t,n,r,i]=e,a=new Float32Array(16);return a[0]=1-2*(n*n+r*r),a[4]=2*(t*n-r*i),a[8]=2*(t*r+n*i),a[1]=2*(t*n+r*i),a[5]=1-2*(t*t+r*r),a[9]=2*(n*r-t*i),a[2]=2*(t*r-n*i),a[6]=2*(n*r+t*i),a[10]=1-2*(t*t+n*n),a[15]=1,a}},n=`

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
`;function r(t){let n=[],r=[],i=[];for(let e of t.split(`
`)){let t=e.trim();if(!t||t.startsWith(`#`))continue;let a=t.split(/\s+/);if(a[0]===`v`)n.push([parseFloat(a[1]),parseFloat(a[2]),parseFloat(a[3])]);else if(a[0]===`vt`)r.push([parseFloat(a[1]),parseFloat(a[2])]);else if(a[0]===`f`){let e=a.slice(1).map(e=>{let t=e.split(`/`);return[parseInt(t[0])-1,t[1]&&t[1]!==``?parseInt(t[1])-1:null]});for(let t=1;t+1<e.length;t++)i.push([e[0],e[t],e[t+1]])}}let a=n.length,o=i.length,s=r.length>0,c=new Float32Array(a*3),l=new Float32Array(a*3),u=new Float32Array(a*2),d=new Uint32Array(o*3),f=new Float32Array(o*3);for(let e=0;e<a;e++)c[e*3]=n[e][0],c[e*3+1]=n[e][1],c[e*3+2]=n[e][2];for(let t=0;t<o;t++){let[[a,o],[c,p],[m,h]]=i[t],g=n[a],_=n[c],v=n[m],y=e.normalize(e.cross(e.sub(_,g),e.sub(v,g)));f[t*3]=y[0],f[t*3+1]=y[1],f[t*3+2]=y[2];for(let e of[a,c,m])l[e*3]+=y[0],l[e*3+1]+=y[1],l[e*3+2]+=y[2];if(d[t*3]=a,d[t*3+1]=c,d[t*3+2]=m,s)for(let[e,t]of[[a,o],[c,p],[m,h]])t!==null&&u[e*2]===0&&u[e*2+1]===0&&(u[e*2]=r[t][0],u[e*2+1]=1-r[t][1])}for(let e=0;e<a;e++){let t=Math.hypot(l[e*3],l[e*3+1],l[e*3+2])||1;l[e*3]/=t,l[e*3+1]/=t,l[e*3+2]/=t}if(!s)for(let e=0;e<a;e++){let t=l[e*3],n=l[e*3+1],r=l[e*3+2];u[e*2]=.5+Math.atan2(r,t)/(2*Math.PI),u[e*2+1]=.5-Math.asin(Math.max(-1,Math.min(1,n)))/Math.PI}return{positions:c,normals:l,uvs:u,indices:d,faceNormals:f,vertexCount:a,triangleCount:o}}function i(e){let t=new Float32Array(e.vertexCount*8);for(let n=0;n<e.vertexCount;n++)t[n*8]=e.positions[n*3],t[n*8+1]=e.positions[n*3+1],t[n*8+2]=e.positions[n*3+2],t[n*8+3]=e.normals[n*3],t[n*8+4]=e.normals[n*3+1],t[n*8+5]=e.normals[n*3+2],t[n*8+6]=e.uvs[n*2],t[n*8+7]=e.uvs[n*2+1];return{vertexData:t,indexData:e.indices}}function a(e){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let s=0;s<e.vertexCount;s++){let c=e.positions[s*3],l=e.positions[s*3+1],u=e.positions[s*3+2];c<t&&(t=c),c>i&&(i=c),l<n&&(n=l),l>a&&(a=l),u<r&&(r=u),u>o&&(o=u)}let s=(t+i)/2,c=(n+a)/2,l=(r+o)/2,u=0;for(let t=0;t<e.vertexCount;t++){let n=e.positions[t*3]-s,r=e.positions[t*3+1]-c,i=e.positions[t*3+2]-l,a=Math.sqrt(n*n+r*r+i*i);a>u&&(u=a)}return{center:[s,c,l],radius:u}}function o(e,t){let n=t.length/3,r=new Float32Array(n*3*11),i=[[1,0,0],[0,1,0],[0,0,1]];for(let a=0;a<n;a++)for(let n=0;n<3;n++){let o=t[a*3+n],s=(a*3+n)*11;r[s]=e[o*8],r[s+1]=e[o*8+1],r[s+2]=e[o*8+2],r[s+3]=e[o*8+3],r[s+4]=e[o*8+4],r[s+5]=e[o*8+5],r[s+6]=i[n][0],r[s+7]=i[n][1],r[s+8]=i[n][2],r[s+9]=e[o*8+6],r[s+10]=e[o*8+7]}return r}function s(){return[0,0,0,1]}function c(e,t){let[n,r,i,a]=e,[o,s,c,l]=t;return[a*o+n*l+r*c-i*s,a*s-n*c+r*l+i*o,a*c+n*s-r*o+i*l,a*l-n*o-r*s-i*c]}function l(e){let t=Math.hypot(e[0],e[1],e[2],e[3])||1;return[e[0]/t,e[1]/t,e[2]/t,e[3]/t]}function u(e,t){let n=e*e+t*t;if(n<=1)return[e,t,Math.sqrt(1-n)];let r=Math.sqrt(n);return[e/r,t/r,0]}function d(t,n){let r=Math.min(1,e.dot(t,n)),i=Math.acos(r);if(i<1e-6)return s();let a=e.cross(t,n),o=e.length(a);if(o<1e-10)return s();let c=Math.sin(i*.5)/o;return l([a[0]*c,a[1]*c,a[2]*c,Math.cos(i*.5)])}var f=class{canvas;rotation=s();dragRotation=s();dragStart=null;camAzimuth=0;camElevation=.3;camDragging=!1;camDragLastX=0;camDragLastY=0;_distance=9;objectSelected=!1;constructor(e){this.canvas=e,this._bindEvents()}saveRotation(){return this._commitDrag(),[...this.rotation]}loadRotation(e){this.rotation=[...e],this.dragRotation=s(),this.dragStart=null}getObjectRotationMatrix(){let e=l(c(this.dragRotation,this.rotation));return t.fromQuat(e)}get distance(){return this._distance}getViewMatrix(e){let n=this._eyePos(e);return t.lookAt(n,e,[0,1,0])}getCamPos(e){return this._eyePos(e)}_eyePos(e){let t=Math.cos(this.camElevation),n=Math.sin(this.camElevation),r=Math.cos(this.camAzimuth),i=Math.sin(this.camAzimuth);return[e[0]+this._distance*t*i,e[1]+this._distance*n,e[2]+this._distance*t*r]}_commitDrag(){this.dragStart&&=(this.rotation=l(c(this.dragRotation,this.rotation)),this.dragRotation=s(),null)}_toNDC(e,t){let n=this.canvas.getBoundingClientRect();return[(e-n.left)/n.width*2-1,(t-n.top)/n.height*-2+1]}_bindEvents(){this.canvas.addEventListener(`mousedown`,e=>{if(e.button!==0)return;let[t,n]=this._toNDC(e.clientX,e.clientY);this.objectSelected?(this.dragStart=u(t,n),this.dragRotation=s()):(this.camDragging=!0,this.camDragLastX=t,this.camDragLastY=n)}),this.canvas.addEventListener(`mousemove`,e=>{let[t,n]=this._toNDC(e.clientX,e.clientY);if(this.objectSelected&&this.dragStart){let e=u(t,n);this.dragRotation=d(this.dragStart,e)}else if(!this.objectSelected&&this.camDragging){let e=t-this.camDragLastX,r=n-this.camDragLastY;this.camAzimuth+=e*Math.PI,this.camElevation=Math.max(-Math.PI/2+.01,Math.min(Math.PI/2-.01,this.camElevation+r*Math.PI)),this.camDragLastX=t,this.camDragLastY=n}});let e=()=>{this.objectSelected&&this.dragStart?(this.rotation=l(c(this.dragRotation,this.rotation)),this.dragRotation=s(),this.dragStart=null):this.camDragging=!1};this.canvas.addEventListener(`mouseup`,e),this.canvas.addEventListener(`mouseleave`,e),this.canvas.addEventListener(`wheel`,e=>{e.preventDefault(),this._distance*=1+e.deltaY*.001,this._distance=Math.max(.5,this._distance)},{passive:!1})}};if(!navigator.gpu)throw Error(`WebGPU not supported in this browser.`);var p=document.querySelector(`#gfx-main`);if(!p)throw Error(`Canvas element #gfx-main not found.`);var m=await navigator.gpu.requestAdapter();if(!m)throw Error(`No WebGPU adapter found.`);var h=await m.requestDevice(),g=p.getContext(`webgpu`),_=navigator.gpu.getPreferredCanvasFormat(),v=null;function y(){p.width=Math.max(1,Math.floor(window.innerWidth*devicePixelRatio)),p.height=Math.max(1,Math.floor(window.innerHeight*devicePixelRatio)),g.configure({device:h,format:_,alphaMode:`premultiplied`}),v?.destroy(),v=h.createTexture({size:[p.width,p.height],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT})}y(),window.addEventListener(`resize`,y);var b=352,x=h.createShaderModule({label:`pipeline`,code:n}),S=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}}]}),C=h.createRenderPipeline({layout:h.createPipelineLayout({bindGroupLayouts:[S]}),vertex:{module:x,entryPoint:`vs_main`,buffers:[{arrayStride:44,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x3`},{shaderLocation:3,offset:36,format:`float32x2`}]}]},fragment:{module:x,entryPoint:`fs_main`,targets:[{format:_}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`}}),w=h.createSampler({magFilter:`linear`,minFilter:`linear`,addressModeU:`repeat`,addressModeV:`repeat`});function T(){let e=h.createTexture({size:[1,1],format:`rgba8unorm`,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return h.queue.writeTexture({texture:e},new Uint8Array([255,255,255,255]),{bytesPerRow:4},[1,1]),e}function E(e){let t=h.createBuffer({size:e.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return h.queue.writeBuffer(t,0,e.buffer),t}function D(){return{tx:0,ty:0,tz:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}}function O(){return{ambient:.12,diffuse:.75,specular:.55,shininess:48,color:`#4a9eff`}}function k(e){let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}var A=0,j=class{id=A++;label;vertexBuffer;drawCount;uniformBuf;texture;bindGroup;useTexture=0;transform;material;savedRotation=s();_uab=new ArrayBuffer(b);_uf32=new Float32Array(this._uab);_uu32=new Uint32Array(this._uab);constructor(e,t,n){this.label=e,this.vertexBuffer=t,this.drawCount=n,this.transform=D(),this.material=O(),this.texture=T(),this.uniformBuf=h.createBuffer({size:b,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroup=this._makeBindGroup()}_makeBindGroup(){return h.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:this.uniformBuf}},{binding:1,resource:w},{binding:2,resource:this.texture.createView()}]})}setTexture(e){this.texture.destroy(),this.texture=e,this.useTexture=1,this.bindGroup=this._makeBindGroup()}worldPos(){return[this.transform.tx,this.transform.ty,this.transform.tz]}buildModel(e){let{tx:n,ty:r,tz:i,rx:a,ry:o,rz:s,sx:c,sy:l,sz:u}=this.transform,d=t.translation(n,r,i),f=t.scaling(c,l,u),p=t.multiply(t.rotationZ(s),t.multiply(t.rotationY(o),t.multiply(t.rotationX(a),e)));return t.multiply(d,t.multiply(p,f))}uploadUniforms(e,n,r,i,a,o,s,c,l){let u=this.buildModel(e),d=t.normalMatrix(u),f=t.multiply(r,t.multiply(n,u)),[p,m,g]=a,_=this.material,[v,y,b]=k(_.color),x=this._uf32,S=this._uu32;x.set(f,0),x.set(u,16),x.set(d,32),x.set(n,48),x[64]=i[0],x[65]=i[1],x[66]=i[2],x[67]=0,x[68]=p,x[69]=m,x[70]=g,x[71]=0,x[72]=_.ambient,x[73]=_.diffuse,x[74]=_.specular,x[75]=_.shininess,x[76]=o[0],x[77]=o[1],x[78]=o[2],S[79]=s,x[80]=v,x[81]=y,x[82]=b,S[83]=this.useTexture,x[84]=c,S[85]=l?1:0,h.queue.writeBuffer(this.uniformBuf,0,this._uab)}destroy(){this.vertexBuffer.destroy(),this.uniformBuf.destroy(),this.texture.destroy()}};function M(e=64,t=64){let n=[];for(let r=0;r<=e;r++){let i=Math.PI*r/e,a=Math.cos(i),o=Math.sin(i);for(let i=0;i<=t;i++){let s=2*Math.PI*i/t,c=Math.cos(s),l=Math.sin(s),u=o*c,d=a,f=o*l;n.push(u,d,f,u,d,f,i/t,r/e)}}let r=[];for(let n=0;n<e;n++)for(let e=0;e<t;e++){let i=n*(t+1)+e,a=i+1,o=i+(t+1),s=o+1;r.push(i,o,a,a,o,s)}return{vd:new Float32Array(n),id:new Uint32Array(r)}}function N(){let e=[{n:[0,0,1],v:[[-1,-1,1,0,1],[1,-1,1,1,1],[1,1,1,1,0],[-1,1,1,0,0]]},{n:[0,0,-1],v:[[1,-1,-1,0,1],[-1,-1,-1,1,1],[-1,1,-1,1,0],[1,1,-1,0,0]]},{n:[-1,0,0],v:[[-1,-1,-1,0,1],[-1,-1,1,1,1],[-1,1,1,1,0],[-1,1,-1,0,0]]},{n:[1,0,0],v:[[1,-1,1,0,1],[1,-1,-1,1,1],[1,1,-1,1,0],[1,1,1,0,0]]},{n:[0,1,0],v:[[-1,1,1,0,1],[1,1,1,1,1],[1,1,-1,1,0],[-1,1,-1,0,0]]},{n:[0,-1,0],v:[[-1,-1,-1,0,1],[1,-1,-1,1,1],[1,-1,1,1,0],[-1,-1,1,0,0]]}],t=[],n=[],r=0;for(let i of e){for(let e of i.v)t.push(e[0],e[1],e[2],...i.n,e[3],e[4]);n.push(r,r+1,r+2,r,r+2,r+3),r+=4}return{vd:new Float32Array(t),id:new Uint32Array(n)}}function P(e,t,n){return new j(e,E(o(t,n)),n.length)}async function F(e,t){let n=r(t),{vertexData:s,indexData:c}=i(n),l=new j(e,E(o(s,c)),c.length),{center:u}=a(n);return l.transform.tx=-u[0],l.transform.ty=-u[1],l.transform.tz=-u[2],l}var I=[],L=-1,R=new f(p);R.objectSelected=!1;function z(){return L>=0&&I[L]?I[L].worldPos():[0,0,0]}function B(e){L>=0&&I[L]&&(I[L].savedRotation=R.saveRotation()),L=e,e>=0&&I[e]?(R.objectSelected=!0,R.loadRotation(I[e].savedRotation)):R.objectSelected=!1,Y(),X()}function V(e){I.push(e),B(I.length-1)}function H(){L<0||I.length===0||(I[L].savedRotation=R.saveRotation(),I[L].destroy(),I.splice(L,1),B(I.length===0?-1:Math.max(0,L-1)))}var U={renderMode:1,lightColor:`#ffffff`},W=[3,6,7];function G(e,t,n,r,i,a){return`<div class="slider-row">
    <span class="slider-label">${t}</span>
    <input type="range" id="${e}" min="${n}" max="${r}" step="${i}" value="${a}">
    <span class="slider-val" id="${e}-val">${Number.isInteger(a)?String(a):a.toFixed(2)}</span>
  </div>`}var K={0:`Gouraud (req.8): lighting computed per vertex, colour interpolated across face.`,1:`Phong (req.8): Blinn-Phong lighting computed per fragment using interpolated normals.`,2:`Normal buffer (req.6): world-space normals encoded as RGB — R=X  G=Y  B=Z.`,3:`Wireframe (req.11): edge detection via barycentric coords. Z-buffer removes hidden surfaces.`,4:`Texture (req.10): spherical UV parameterisation mapped onto object, multiplied by Phong.`},q=document.createElement(`div`);q.id=`gui`,q.innerHTML=`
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
    ${G(`mt-ambient`,`Ambient (Ka)`,0,1,.01,.12)}
    ${G(`mt-diffuse`,`Diffuse (Kd)`,0,1,.01,.75)}
    ${G(`mt-specular`,`Specular (Ks)`,0,1,.01,.55)}
    ${G(`mt-shine`,`Shininess (n)`,1,256,1,48)}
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
`,document.body.appendChild(q);function J(e,t){let n=document.getElementById(e),r=document.getElementById(`${e}-val`);n&&(n.value=String(t),r&&(r.textContent=Number.isInteger(t)?String(t):t.toFixed(2)))}function Y(){let e=document.getElementById(`object-list`);e.innerHTML=``,I.forEach((t,n)=>{let r=document.createElement(`button`);r.className=`obj-list-btn`+(n===L?` active`:``),r.textContent=`${n+1}. ${t.label}`,r.addEventListener(`click`,()=>B(n===L?-1:n)),e.appendChild(r)})}function X(){let e=document.getElementById(`inspector-title`);if(L<0||!I[L]){e.textContent=`No selection — camera orbit mode`;return}let t=I[L];e.textContent=`Selected: ${t.label}`;let n=t.material;J(`mt-ambient`,n.ambient),J(`mt-diffuse`,n.diffuse),J(`mt-specular`,n.specular),J(`mt-shine`,n.shininess),document.getElementById(`mt-color`).value=n.color,document.getElementById(`use-texture`).checked=t.useTexture===1}function Z(){document.getElementById(`mode-desc`).textContent=K[U.renderMode]}Z(),document.querySelectorAll(`.mode-btn`).forEach(e=>{e.addEventListener(`click`,()=>{U.renderMode=Number(e.dataset.id),document.querySelectorAll(`.mode-btn`).forEach(e=>e.classList.remove(`active`)),e.classList.add(`active`),Z()})}),document.getElementById(`add-sphere`).addEventListener(`click`,()=>{let{vd:e,id:t}=M(64,64);V(P(`Sphere`,e,t))}),document.getElementById(`add-cube`).addEventListener(`click`,()=>{let{vd:e,id:t}=N();V(P(`Cube`,e,t))}),document.getElementById(`obj-upload`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];t&&V(await F(t.name.replace(`.obj`,``),await t.text()))}),document.getElementById(`btn-remove`).addEventListener(`click`,H),document.getElementById(`btn-deselect`).addEventListener(`click`,()=>B(-1)),document.getElementById(`g-lightColor`).addEventListener(`input`,e=>{U.lightColor=e.target.value});function Q(e,t){let n=document.getElementById(e),r=document.getElementById(`${e}-val`);n?.addEventListener(`input`,()=>{let e=parseFloat(n.value);r&&(r.textContent=Number.isInteger(e)?String(e):e.toFixed(2)),L>=0&&I[L]&&t(I[L],e)})}Q(`mt-ambient`,(e,t)=>e.material.ambient=t),Q(`mt-diffuse`,(e,t)=>e.material.diffuse=t),Q(`mt-specular`,(e,t)=>e.material.specular=t),Q(`mt-shine`,(e,t)=>e.material.shininess=t),document.getElementById(`mt-color`).addEventListener(`input`,e=>{L>=0&&I[L]&&(I[L].material.color=e.target.value)}),document.getElementById(`tex-upload`).addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(!t||L<0||!I[L])return;let n=await createImageBitmap(t,{colorSpaceConversion:`none`}),r=h.createTexture({size:[n.width,n.height],format:`rgba8unorm`,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});h.queue.copyExternalImageToTexture({source:n},{texture:r},[n.width,n.height]),I[L].setTexture(r),document.getElementById(`use-texture`).checked=!0}),document.getElementById(`use-texture`).addEventListener(`change`,e=>{L>=0&&I[L]&&(I[L].useTexture=e.target.checked?1:0)});{let{vd:e,id:t}=M(64,64),n=P(`Sphere`,e,t);n.transform.tx=-2.5,I.push(n)}{let{vd:e,id:t}=N(),n=P(`Cube`,e,t);n.transform.tx=2.5,I.push(n)}L=-1,R.objectSelected=!1,Y(),X();var ee=performance.now();function $(e){let n=(e-ee)/1e3,r=p.width/p.height,i=t.perspective(60*Math.PI/180,r,.05,300),a=k(U.lightColor),o=z(),c=R.getViewMatrix(o),l=R.getCamPos(o),u=[l[0]+W[0],l[1]+W[1],l[2]+W[2]],d=L>=0&&I[L]?R.getObjectRotationMatrix():t.fromQuat(s()),f=h.createCommandEncoder(),m=f.beginRenderPass({colorAttachments:[{view:g.getCurrentTexture().createView(),clearValue:{r:.1,g:.05,b:.15,a:1},loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:v.createView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});m.setPipeline(C);for(let e=0;e<I.length;e++){let r=I[e],o=e===L,s=o?d:t.fromQuat(r.savedRotation);r.uploadUniforms(s,c,i,u,a,l,U.renderMode,n,o),m.setBindGroup(0,r.bindGroup),m.setVertexBuffer(0,r.vertexBuffer),m.draw(r.drawCount)}m.end(),h.queue.submit([f.finish()]),requestAnimationFrame($)}requestAnimationFrame($);