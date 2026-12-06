// Animated film grain. One WebGL canvas draws fresh noise at 24 fps and is
// blended with `overlay` (texture in the mid-tones); a 2D copy is blended
// with `screen` (or `multiply` on white) so pure black and pure white get
// grain too, like the photocopied references.

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform float t;
uniform float amount;
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + t);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  vec2 c = gl_FragCoord.xy;
  // Sum of three hashes ~ gaussian, which reads as film rather than TV static.
  float n = (hash(c) + hash(c + 17.3) + hash(c + 41.7)) / 3.0;
  n = (n - 0.5) * amount + 0.5;
  // A whisper of frame-to-frame flicker.
  n += (hash(vec2(t * 91.0, 3.0)) - 0.5) * 0.025;
  gl_FragColor = vec4(vec3(n), 1.0);
}
`;

export class Grain {
  private gl: WebGLRenderingContext | null;
  private uT: WebGLUniformLocation | null = null;
  private uAmount: WebGLUniformLocation | null = null;
  private copy: CanvasRenderingContext2D | null;
  private last = 0;
  private fallbackNoise: ImageData | null = null;
  /** 0..1, drives the opacity of both layers. Tween this. */
  level = 0.35;

  constructor(
    private a: HTMLCanvasElement,
    private b: HTMLCanvasElement,
  ) {
    this.gl = a.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
    this.copy = b.getContext("2d");
    if (this.gl) this.setup(this.gl);
  }

  private setup(gl: WebGLRenderingContext) {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      this.gl = null;
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.uT = gl.getUniformLocation(prog, "t");
    this.uAmount = gl.getUniformLocation(prog, "amount");
    gl.viewport(0, 0, this.a.width, this.a.height);
  }

  frame(now: number) {
    this.a.style.opacity = String(Math.min(1, this.level * 1.6));
    this.b.style.opacity = String(this.level * 0.32);
    if (now - this.last < 1000 / 24) return;
    this.last = now;

    if (this.gl) {
      const gl = this.gl;
      gl.uniform1f(this.uT, (now % 100000) / 1000 + Math.random());
      gl.uniform1f(this.uAmount, 2.2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.copy?.drawImage(this.a, 0, 0);
    } else if (this.copy) {
      // No WebGL: draw noise on the CPU into the second canvas only.
      const { width: w, height: h } = this.b;
      this.fallbackNoise ??= this.copy.createImageData(w, h);
      const d = this.fallbackNoise.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      this.copy.putImageData(this.fallbackNoise, 0, 0);
      this.a.style.display = "none";
      this.b.style.opacity = String(this.level * 0.6);
      this.b.style.mixBlendMode = "overlay";
    }
  }
}
