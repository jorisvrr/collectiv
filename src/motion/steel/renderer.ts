import { clamp } from '../core/easing';
import { createCamera, cross, normalize, pickPlate, projectBounds, scale, viewProjection } from './camera';
import type { SteelData } from './data';
import { fitRegion, type Region } from './region';
import { lamps, PLATE_INDICES, plateMaterials, plateStart, plateThickness, toneCurve, type Vec3 } from './scene';
import { objectFragmentShader, objectVertexShader } from './shaders/object';
import { averageFragmentShader, placeFragmentShader, screenVertexShader } from './shaders/screen';
import type { DrawOptions, ObjectRenderer, ObjectState } from './types';

type Uniforms = Record<string, WebGLUniformLocation | null>;
type Targets = {
  width: number;
  height: number;
  framebuffers: WebGLFramebuffer[];
  textures: WebGLTexture[];
  renderbuffers: WebGLRenderbuffer[];
  /** Index of the texture with the latest average: 1 or 2. */
  current: 1 | 2;
};

const WARM_LAMP = 3;
const WARM_POSITION: Vec3 = [0.5, 3.6, 0.9];

/**
 * The steel object, calculated live for every screen pixel with WebGL2.
 * Ported from steel.js of the approved prototype. Camera, lamps, materials and shader are unchanged.
 * New: only the part of the canvas around the object is calculated, which needs far less memory for the same picture.
 */
export class SteelRenderer implements ObjectRenderer {
  private readonly program: WebGLProgram;
  private readonly average: WebGLProgram;
  private readonly place: WebGLProgram;
  private readonly shaders: WebGLShader[] = [];
  private readonly buffers: WebGLBuffer[] = [];
  private readonly textures: WebGLTexture[] = [];
  private readonly empty: WebGLVertexArrayObject;
  private readonly parallel: { COMPLETION_STATUS_KHR: number } | null;
  private readonly float: boolean;
  private uniforms: Uniforms = {};
  private averageUniforms: Uniforms = {};
  private placeUniforms: Uniforms = {};
  private targets: Targets | null = null;
  private usable = false;

  private frame = 0;
  private averaged = 0;
  private lastRegion = '';

  /** Returns null when the browser has no WebGL2. */
  static create(canvas: HTMLCanvasElement, data: SteelData): SteelRenderer | null {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    return gl && !gl.isContextLost() ? new SteelRenderer(gl, canvas, data) : null;
  }

  private constructor(
    readonly gl: WebGL2RenderingContext,
    private readonly canvas: HTMLCanvasElement,
    data: SteelData,
  ) {
    this.program = this.link(objectVertexShader, objectFragmentShader);
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.buffer(gl.ARRAY_BUFFER, data.vertices);
    this.buffer(gl.ELEMENT_ARRAY_BUFFER, data.indices);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.SHORT, true, 16, 8);

    data.lampTables.forEach((table, unit) =>
      this.texture(unit, 64, 64, table, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR),
    );
    const tone = new Uint8Array(1024);
    toneCurve.forEach((value, i) =>
      tone.set(
        [value, value, value, 65280].map((v) => Math.min(255, Math.round(v / 256))),
        i * 4,
      ),
    );
    this.texture(2, 256, 1, tone, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.texture(3, 64, 64, data.noise, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 0);

    /* 4x multisampling, then averaging of successive pictures while nothing moves: the grain disappears like in the Blender render */
    this.float = Boolean(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'));
    this.average = this.link(screenVertexShader, averageFragmentShader);
    this.place = this.link(screenVertexShader, placeFragmentShader);
    this.empty = gl.createVertexArray();
  }

  ready(): boolean {
    return !this.parallel || Boolean(this.gl.getProgramParameter(this.program, this.parallel.COMPLETION_STATUS_KHR));
  }

  finish(): boolean {
    const { gl } = this;
    for (const program of [this.program, this.average, this.place]) {
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) continue;
      const log = this.shaders.map((s) => gl.getShaderInfoLog(s)).find(Boolean) ?? gl.getProgramInfoLog(program);
      if (!gl.isContextLost()) console.warn('The steel object cannot be drawn on this device.', log);
      return false;
    }
    this.uniforms = this.locate(this.program);
    this.averageUniforms = this.locate(this.average);
    this.placeUniforms = this.locate(this.place);
    const u = this.uniforms;
    gl.useProgram(this.program);
    gl.uniform1i(u.uT1, 0);
    gl.uniform1i(u.uT2, 1);
    gl.uniform1i(u.uTone, 2);
    gl.uniform1i(u.uBlue, 3);
    gl.uniform1fv(u.uTh, plateThickness);
    gl.uniform4fv(u.uMt, plateMaterials);
    gl.uniform1f(u.uGrain, 1);
    gl.uniform1f(u.uGain, 1);
    this.usable = true;
    return true;
  }

  draw(state: ObjectState, options: DrawOptions): void {
    if (!this.usable) return;
    const { gl } = this;
    const resolution = options.scale;
    const canvas = { width: this.canvas.width * resolution, height: this.canvas.height * resolution };
    const at = (plate: number) => {
      const p = state.plates?.[plate] ?? state.view;
      return { x: p.x * resolution, y: p.y * resolution, size: p.size * resolution };
    };
    const camera = createCamera(state);
    const matrix = viewProjection(camera);
    const region = fitRegion(projectBounds(matrix, state.angles, state.offsets, at), canvas, this.targets);
    if (!region) {
      this.clear();
      return;
    }

    const targets = this.allocate(region.width, region.height);
    const key = [region.left, region.bottom, region.width, region.height, resolution].join();
    if (!options.still || key !== this.lastRegion) this.averaged = 0;
    this.lastRegion = key;
    this.frame++;

    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.framebuffers[0]);
    gl.viewport(0, 0, region.width, region.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    const u = this.uniforms;
    gl.uniformMatrix4fv(u.uVP, false, matrix);
    gl.uniform3fv(u.uCam, camera.position);
    this.light(state, camera.toObject);
    gl.uniform1i(u.uRays, options.rays);
    gl.uniform1i(u.uSh, options.rays);
    gl.uniform1i(u.uS2, options.second);
    const n = this.frame;
    gl.uniform3f(u.uFr, (n * 13) % 64, (n * 29) % 64, (n * 0.61803) % 1);

    const poses = state.angles.flatMap((angle, k) => [
      Math.cos(angle),
      Math.sin(angle),
      plateStart[k] + state.offsets[k],
      0,
    ]);
    gl.uniform4fv(u.uP, poses);
    const top = canvas.height - region.bottom - region.height;
    for (let k = 0; k < state.angles.length; k++) {
      const { x, y, size } = at(k);
      if (size < 0.002) continue;
      const loose = state.plates?.[k];
      const along = plateStart[k] + state.offsets[k];
      gl.uniform4f(u.uPl, poses[k * 4], poses[k * 4 + 1], along, 0);
      gl.uniform1f(u.uSolo, loose?.solo ? 1 : 0);
      gl.uniform3f(u.uShift, 0, along * (loose?.follow ?? 0), 0);
      gl.uniform4f(
        u.uScr,
        ((x - region.left) / region.width) * 2 - 1,
        1 - ((y - top) / region.height) * 2,
        size / region.width,
        size / region.height,
      );
      gl.uniform1i(u.uId, k);
      gl.drawElements(gl.TRIANGLES, PLATE_INDICES, gl.UNSIGNED_SHORT, k * PLATE_INDICES * 2);
    }
    this.present(targets, region, resolution);
  }

  pick(state: ObjectState, x: number, y: number): number {
    return pickPlate(state, x, y);
  }

  clear(): void {
    const { gl } = this;
    if (!this.usable) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.averaged = 0;
  }

  rest(): void {
    const { gl, targets } = this;
    if (!targets) return;
    targets.framebuffers.forEach((x) => gl.deleteFramebuffer(x));
    targets.textures.forEach((x) => gl.deleteTexture(x));
    targets.renderbuffers.forEach((x) => gl.deleteRenderbuffer(x));
    this.targets = null;
    this.averaged = 0;
  }

  /** The context itself stays usable, so the same canvas can receive a new renderer. React needs that in development. */
  dispose(): void {
    const { gl } = this;
    this.usable = false;
    this.rest();
    gl.bindVertexArray(null);
    gl.disableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.useProgram(null);
    this.buffers.forEach((x) => gl.deleteBuffer(x));
    this.textures.forEach((x) => gl.deleteTexture(x));
    gl.deleteVertexArray(this.empty);
    this.shaders.forEach((x) => gl.deleteShader(x));
    [this.program, this.average, this.place].forEach((x) => gl.deleteProgram(x));
  }

  /** Six rectangular studio lamps. The first follows the pointer, the fourth moves behind the opening for the warm light. */
  private light(state: ObjectState, toObject: (p: Vec3) => Vec3): void {
    const { gl, uniforms: u } = this;
    const [cx, cy] = state.light;
    const warmth = state.warmth > 0.002 ? state.warmth : 0;
    const centres: number[] = [];
    const across: number[] = [];
    const along: number[] = [];
    const strength: number[] = [];
    lamps.forEach((lamp, i) => {
      let position = lamp.position;
      let size = lamp.size;
      if (i === 0) position = [-3.6 + cx * 3.4, -2.2 - Math.abs(cx) * 0.8, 3.4 + cy];
      if (i === WARM_LAMP && warmth) {
        position = lamp.position.map((v, j) => v + (WARM_POSITION[j] - v) * warmth) as Vec3;
        size = [lamp.size[0] + 1.9 * warmth, lamp.size[1] - 2.8 * warmth];
      }
      const z = normalize(scale(position, -1));
      const x = normalize(cross(z, [0, 0, 1]));
      const y = cross(x, z);
      const towards = i === 0 ? 1 + 0.5 * Math.max(0, -cx) : i === 1 ? 1 + 0.9 * Math.max(0, cx) : 1;
      const power = lamp.power * state.dim * towards * (i === WARM_LAMP ? 1 + warmth * 7 : 1);
      const e = power / (Math.PI * size[0] * size[1]);
      const warm = i === WARM_LAMP ? warmth : i === 5 ? warmth * 0.35 : 0;
      centres.push(...toObject(position));
      across.push(...toObject(scale(x, size[0] / 2)));
      along.push(...toObject(scale(y, size[1] / 2)));
      strength.push(e, e * (1 - 0.24 * warm), e * (1 - 0.52 * warm));
    });
    gl.uniform3fv(u.uLc, centres);
    gl.uniform3fv(u.uLx, across);
    gl.uniform3fv(u.uLy, along);
    gl.uniform3fv(u.uLe, strength);
  }

  /** Averages the new picture with the previous ones and puts the result in its place on the canvas. */
  private present(targets: Targets, region: Region, resolution: number): void {
    const { gl } = this;
    const { width, height, framebuffers, textures, current } = targets;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffers[0]);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffers[1]);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);

    const next = current === 1 ? 2 : 1;
    gl.useProgram(this.average);
    gl.uniform1i(this.averageUniforms.a, 4);
    gl.uniform1i(this.averageUniforms.b, 5);
    gl.uniform1f(this.averageUniforms.k, 1 / (this.averaged + 1));
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, textures[0]);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, textures[current]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[next + 1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.averaged++;

    gl.useProgram(this.place);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const area = [region.left, region.bottom, region.width, region.height].map((v) => v / resolution);
    gl.viewport(Math.floor(area[0]), Math.floor(area[1]), Math.ceil(area[2]), Math.ceil(area[3]));
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, textures[next]);
    gl.uniform1i(this.placeUniforms.a, 4);
    gl.uniform4f(this.placeUniforms.area, area[0], area[1], area[2], area[3]);
    gl.uniform1i(this.placeUniforms.exact, resolution === 1 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    targets.current = next;
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
  }

  private allocate(width: number, height: number): Targets {
    if (this.targets && this.targets.width === width && this.targets.height === height) return this.targets;
    this.rest();
    const { gl } = this;
    const samples = clamp(gl.getParameter(gl.MAX_SAMPLES) as number, 0, 4);
    const renderbuffers = [gl.RGBA8, gl.DEPTH_COMPONENT24].map((format) => {
      const buffer = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
      return buffer;
    });
    const framebuffers = [0, 1, 2, 3].map(() => gl.createFramebuffer());
    const textures = [0, 1, 2].map((i) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, i && this.float ? gl.RGBA16F : gl.RGBA8, width, height);
      this.sampling(gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[i + 1]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return texture;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[0]);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, renderbuffers[0]);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, renderbuffers[1]);
    this.targets = { width, height, framebuffers, textures, renderbuffers, current: 1 };
    return this.targets;
  }

  private link(vertex: string, fragment: string): WebGLProgram {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) continue; // only without a context; finish() reports that
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      this.shaders.push(shader);
    }
    gl.linkProgram(program);
    return program;
  }

  private locate(program: WebGLProgram): Uniforms {
    const { gl } = this;
    const found: Uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i)?.name.replace('[0]', '');
      if (name) found[name] = gl.getUniformLocation(program, name);
    }
    return found;
  }

  private buffer(target: number, data: Uint8Array<ArrayBuffer>): void {
    const { gl } = this;
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    this.buffers.push(buffer);
  }

  private texture(
    unit: number,
    width: number,
    height: number,
    data: ArrayBufferView,
    internal: number,
    format: number,
    type: number,
    filter: number,
  ): void {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, data);
    this.sampling(filter);
    this.textures.push(texture);
  }

  private sampling(filter: number): void {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
}
