// Hardware-Accelerated WebGL/GLSL Shader for MinionsArt Stylized Lava
// Faithful to MinionsArt's Unity Shader Graph tutorial & Cel-Shaded Wind Waker aesthetic.
// Deep obsidian/basalt base with stepped incandescent lava streams and high-contrast glowing neon veins.

function hexToRgbVec(hex) {
  if (!hex) return [0.9, 0.2, 0.05];
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  const r = ((bigint >> 16) & 255) / 255.0;
  const g = ((bigint >> 8) & 255) / 255.0;
  const b = (bigint & 255) / 255.0;
  return [r, g, b];
}

export const MAGMA_PALETTES = {
  'classic-magma': {
    id: 'classic-magma',
    name: 'Magma Cel-Shaded',
    crustDark: '#4a0308',      // Fundo Vermelho Rubro Escuro
    crustLight: '#6e0710',     // Fundo Vermelho Rubro Intermediário
    coolingCrimson: '#990c17', // Borda Vermelho Rubro Vivo
    lavaOrange: '#ff5e00',     // Strokes Neon Laranja Brilhante
    lavaGold: '#ffb300',       // Transição Dourada Incandescente
    coreHot: '#ffd600',        // Núcleo Amarelo Brilhante
    highlight: '#fff59d'       // Linha de Pico Amarelada Quente
  },
  'infernal-blood': {
    id: 'infernal-blood',
    name: 'Inferno Carmesim',
    crustDark: '#380205',
    crustLight: '#5a040b',
    coolingCrimson: '#88001b',
    lavaOrange: '#ff2a3a',
    lavaGold: '#ff758f',
    coreHot: '#ffe5ec',
    highlight: '#fff3b0'
  },
  'toxic-acid': {
    id: 'toxic-acid',
    name: 'Magma Tóxico / Peste Verde',
    crustDark: '#0a2e12',
    crustLight: '#124e20',
    coolingCrimson: '#1b7a35',
    lavaOrange: '#00e64d',
    lavaGold: '#66ff88',
    coreHot: '#ccffdd',
    highlight: '#f0fff4'
  },
  'astral-void': {
    id: 'astral-void',
    name: 'Plasma Astral / Chama Cósmica',
    crustDark: '#20083b',
    crustLight: '#350e61',
    coolingCrimson: '#5c19aa',
    lavaOrange: '#9d4edd',
    lavaGold: '#c77dff',
    coreHot: '#e0aaff',
    highlight: '#fff1c2'
  }
};

const VERTEX_SHADER_SRC = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = (a_position + 1.0) * 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;
  varying vec2 v_uv;

  uniform vec2 u_resolution;
  uniform vec2 u_viewportSize;
  uniform vec2 u_camera;
  uniform float u_zoom;
  uniform float u_time;

  // MinionsArt Magma Parameters
  uniform float u_flowSpeed;
  uniform float u_crustScale;
  uniform float u_heatIntensity;

  // Thermal Color Palette
  uniform vec3 u_crustDark;
  uniform vec3 u_crustLight;
  uniform vec3 u_coolingCrimson;
  uniform vec3 u_lavaOrange;
  uniform vec3 u_lavaGold;
  uniform vec3 u_coreHot;
  uniform vec3 u_highlight;

  const float TWOPI = 6.283185307;
  const float SIXPI = 18.84955592;

  // Optimized Voronoi Circle Distance Function (3tKBDz / MinionsArt cellular mesh)
  float circ(vec2 pos, vec2 c, float s) {
    c = abs(pos - c);
    c = min(c, 1.0 - c);
    float d2 = dot(c, c);
    return (d2 < s) ? smoothstep(s, s * 0.92, d2) * -1.0 : 0.0;
  }

  // Procedural Caustic / Cellular Network Layer
  float lavalayer(vec2 uv) {
    uv = mod(uv, 1.0);
    float ret = 1.0;
    ret += circ(uv, vec2(0.37378, 0.277169), 0.0268181);
    ret += circ(uv, vec2(0.0317477, 0.540372), 0.0193742);
    ret += circ(uv, vec2(0.430044, 0.882218), 0.0232337);
    ret += circ(uv, vec2(0.641033, 0.695106), 0.0117864);
    ret += circ(uv, vec2(0.0146398, 0.0791346), 0.0299458);
    ret += circ(uv, vec2(0.43871, 0.394445), 0.0289087);
    ret += circ(uv, vec2(0.909446, 0.878141), 0.028466);
    ret += circ(uv, vec2(0.310149, 0.686637), 0.0128496);
    ret += circ(uv, vec2(0.928617, 0.195986), 0.0152041);
    ret += circ(uv, vec2(0.0438506, 0.868153), 0.0268601);
    ret += circ(uv, vec2(0.308619, 0.194937), 0.00806102);
    ret += circ(uv, vec2(0.349922, 0.449714), 0.00928667);
    ret += circ(uv, vec2(0.0449556, 0.953415), 0.023126);
    ret += circ(uv, vec2(0.117761, 0.503309), 0.0151272);
    ret += circ(uv, vec2(0.563517, 0.244991), 0.0292322);
    ret += circ(uv, vec2(0.566936, 0.954457), 0.00981141);
    ret += circ(uv, vec2(0.0489944, 0.200931), 0.0178746);
    ret += circ(uv, vec2(0.569297, 0.624893), 0.0132408);
    ret += circ(uv, vec2(0.298347, 0.710972), 0.0114426);
    ret += circ(uv, vec2(0.878141, 0.771279), 0.00322719);
    ret += circ(uv, vec2(0.150995, 0.376221), 0.00216157);
    ret += circ(uv, vec2(0.119673, 0.541984), 0.0124621);
    ret += circ(uv, vec2(0.629598, 0.295629), 0.0198736);
    ret += circ(uv, vec2(0.334357, 0.266278), 0.0187145);
    ret += circ(uv, vec2(0.918044, 0.968163), 0.0182928);
    ret += circ(uv, vec2(0.965445, 0.505026), 0.006348);
    ret += circ(uv, vec2(0.514847, 0.865444), 0.00623523);
    ret += circ(uv, vec2(0.710575, 0.0415131), 0.00322689);
    ret += circ(uv, vec2(0.71403, 0.576945), 0.0215641);
    ret += circ(uv, vec2(0.748873, 0.413325), 0.0110795);
    ret += circ(uv, vec2(0.0623365, 0.896713), 0.0236203);
    ret += circ(uv, vec2(0.980482, 0.473849), 0.00573439);
    ret += circ(uv, vec2(0.647463, 0.654349), 0.0188713);
    ret += circ(uv, vec2(0.651406, 0.981297), 0.00710875);
    ret += circ(uv, vec2(0.428928, 0.382426), 0.0298806);
    ret += circ(uv, vec2(0.811545, 0.62568), 0.00265539);
    ret += circ(uv, vec2(0.400787, 0.74162), 0.00486609);
    ret += circ(uv, vec2(0.331283, 0.418536), 0.00598028);
    ret += circ(uv, vec2(0.894762, 0.0657997), 0.00760375);
    ret += circ(uv, vec2(0.525104, 0.572233), 0.0141796);
    ret += circ(uv, vec2(0.431526, 0.911372), 0.0213234);
    ret += circ(uv, vec2(0.658212, 0.910553), 0.000741023);
    ret += circ(uv, vec2(0.514523, 0.243263), 0.0270685);
    ret += circ(uv, vec2(0.0249494, 0.252872), 0.00876653);
    ret += circ(uv, vec2(0.502214, 0.47269), 0.0234534);
    ret += circ(uv, vec2(0.693271, 0.431469), 0.0246533);
    ret += circ(uv, vec2(0.415, 0.884418), 0.0271696);
    ret += circ(uv, vec2(0.149073, 0.41204), 0.00497198);
    ret += circ(uv, vec2(0.533816, 0.897634), 0.00650833);
    ret += circ(uv, vec2(0.0409132, 0.83406), 0.0191398);
    ret += circ(uv, vec2(0.638585, 0.646019), 0.0206129);
    ret += circ(uv, vec2(0.660342, 0.966541), 0.0053511);
    ret += circ(uv, vec2(0.513783, 0.142233), 0.00471653);
    return max(ret, 0.0);
  }

  void main() {
    // 1. World Coordinate Mapping
    vec2 worldOffset = vec2(v_uv.x * u_viewportSize.x, (1.0 - v_uv.y) * u_viewportSize.y) / u_zoom;
    vec2 worldPos = u_camera + worldOffset;

    // 2. Fluid Time & Scale Calculation (MinionsArt Dual Panning & Harmonic Distortion)
    float iTime = u_time * u_flowSpeed;
    vec2 wuv = worldPos * (0.0035 * u_crustScale);

    // Parallax Height Distortion
    float h1 = sin(wuv.x + iTime * 0.75);
    float h2 = sin(0.841471 * wuv.x - 0.540302 * wuv.y + iTime * 0.75);
    wuv += vec2(h1, h2) * 0.022;

    // Dual-Layer Harmonic Texture Distortion
    float d1 = mod(wuv.x + wuv.y, TWOPI) + iTime * 0.15;
    float d2 = mod((wuv.x + wuv.y + 0.25) * 1.3, SIXPI) + iTime * 0.55;
    vec2 dist = vec2(
      sin(d1) * 0.16 + sin(d2) * 0.05,
      cos(d1) * 0.16 + cos(d2) * 0.05
    );

    // 3. Dual Cellular Voronoi Layers (MinionsArt Dual Panning Motion)
    float layer1 = lavalayer(wuv + dist.xy);
    float layer2 = lavalayer(vec2(1.0) - wuv - dist.yx);

    // 4. Base Ruby Red Ground Plates (Vermelho Rubro Sólido e Aconchegante)
    vec3 col = mix(u_crustDark, u_crustLight, layer1 * 0.45);

    // 5. Dynamic Neon Pulse (Highly visible rhythmic breathing + spatial traveling waves)
    float pulseA = sin(iTime * 3.4) * 0.5 + 0.5; // 0.0 to 1.0
    float pulseB = sin(iTime * 1.8 + (wuv.x + wuv.y) * 3.8) * 0.5 + 0.5;
    float neonGlow = 0.70 + 0.50 * pulseA + 0.30 * pulseB; // 0.70 to 1.50x brightness pulse

    // Crack Vein and Core Detection (MinionsArt Multi-Step Ramp)
    float veinValue = max(layer1, layer2);
    float coreVein = layer1 * layer2;

    // Step 1: Soft Blurred Neon Orange Outer Glow (Strokes desfocados brilhando em neon laranja)
    if (veinValue > 0.03) {
      float outerGlow = smoothstep(0.03, 0.55, veinValue) * (0.75 * neonGlow);
      col = mix(col, u_lavaOrange, outerGlow);
    }

    // Step 2: Cooling Crimson Transition on Ruby Plate Edges
    if (layer1 > 0.02 || layer2 > 0.02) {
      float t = smoothstep(0.02, 0.24, veinValue);
      col = mix(col, u_coolingCrimson, t);
    }

    // Step 3: Main Flowing Lava Stream with Intense Neon Orange Stroke
    if (layer1 > 0.18 || layer2 > 0.18) {
      float t = smoothstep(0.18, 0.52, veinValue);
      vec3 activeOrange = u_lavaOrange * (1.10 + 0.45 * neonGlow);
      col = mix(col, activeOrange, t);
    }

    // Step 4: Bright High-Heat Golden Stream
    if (layer1 > 0.46 || layer2 > 0.46) {
      float t = smoothstep(0.46, 0.78, veinValue);
      vec3 activeGold = u_lavaGold * (1.10 + 0.40 * neonGlow);
      col = mix(col, activeGold, t);
    }

    // Step 5: Incandescent Core Line (Amarelo Dourado Quente)
    if (layer2 > 0.65 || coreVein > 0.08) {
      float t = smoothstep(0.65, 0.90, layer2);
      float tc = smoothstep(0.08, 0.40, coreVein);
      float coreMix = max(t, tc);
      vec3 activeCore = u_coreHot * (1.15 + 0.50 * neonGlow) * u_heatIntensity;
      col = mix(col, activeCore, coreMix);
    }

    // Step 6: Warm Yellowish Peak Highlight Line (Amarelada com super brilho neon pulsante)
    if (layer2 > 0.82 || coreVein > 0.30) {
      float t = max(smoothstep(0.82, 0.98, layer2), smoothstep(0.30, 0.68, coreVein));
      col = mix(col, u_highlight, t * clamp(neonGlow, 0.9, 1.5));
    }

    // Step 7: Final Neon Bloom / Soft Blurred Halo in Orange onto Ruby Background
    if (veinValue > 0.08) {
      float halo = smoothstep(0.08, 0.70, veinValue) * (0.45 * neonGlow);
      col += u_lavaOrange * halo;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class WebGLMagmaShader {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.gl = this.canvas.getContext('webgl', {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });

    this.isSupported = !!this.gl;
    this.program = null;
    this.locations = {};

    if (this.isSupported) {
      this.initShader();
    }
  }

  initShader() {
    const gl = this.gl;
    const vShader = this.compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fShader = this.compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);

    if (!vShader || !fShader) {
      this.isSupported = false;
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vShader);
    gl.attachShader(prog, fShader);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('WebGLMagmaShader Link failed:', gl.getProgramInfoLog(prog));
      this.isSupported = false;
      return;
    }

    this.program = prog;
    gl.useProgram(prog);

    // Quad geometry covering viewport
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1
    ]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations cache
    this.locations = {
      resolution: gl.getUniformLocation(prog, 'u_resolution'),
      viewportSize: gl.getUniformLocation(prog, 'u_viewportSize'),
      camera: gl.getUniformLocation(prog, 'u_camera'),
      zoom: gl.getUniformLocation(prog, 'u_zoom'),
      time: gl.getUniformLocation(prog, 'u_time'),
      flowSpeed: gl.getUniformLocation(prog, 'u_flowSpeed'),
      crustScale: gl.getUniformLocation(prog, 'u_crustScale'),
      heatIntensity: gl.getUniformLocation(prog, 'u_heatIntensity'),
      crustDark: gl.getUniformLocation(prog, 'u_crustDark'),
      crustLight: gl.getUniformLocation(prog, 'u_crustLight'),
      coolingCrimson: gl.getUniformLocation(prog, 'u_coolingCrimson'),
      lavaOrange: gl.getUniformLocation(prog, 'u_lavaOrange'),
      lavaGold: gl.getUniformLocation(prog, 'u_lavaGold'),
      coreHot: gl.getUniformLocation(prog, 'u_coreHot'),
      highlight: gl.getUniformLocation(prog, 'u_highlight')
    };
  }

  compileShader(type, src) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('WebGLMagmaShader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  render(width, height, camX, camY, zoom, timeSec, config = {}) {
    if (!this.isSupported || !this.gl || !this.program) return null;
    const gl = this.gl;

    const maxDim = 2048;
    const defaultScale = (typeof document !== 'undefined' && document.body?.classList?.contains('is-mobile-device')) ? 0.75 : 1.0;
    const scale = config.resolutionScale !== undefined ? config.resolutionScale : defaultScale;
    const w = Math.max(32, Math.min(Math.floor(width * scale), maxDim));
    const h = Math.max(32, Math.min(Math.floor(height * scale), maxDim));

    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      gl.viewport(0, 0, w, h);
    }

    gl.useProgram(this.program);

    const pal = MAGMA_PALETTES[config.paletteId] || MAGMA_PALETTES['classic-magma'];

    gl.uniform2f(this.locations.resolution, w, h);
    gl.uniform2f(this.locations.viewportSize, width, height);
    gl.uniform2f(this.locations.camera, camX, camY);
    gl.uniform1f(this.locations.zoom, zoom || 1.0);
    gl.uniform1f(this.locations.time, timeSec || 0.0);

    // MinionsArt Flow Parameters
    gl.uniform1f(this.locations.flowSpeed, config.flowSpeed !== undefined ? config.flowSpeed : 1.0);
    gl.uniform1f(this.locations.crustScale, config.crustScale !== undefined ? config.crustScale : 1.0);
    gl.uniform1f(this.locations.heatIntensity, config.heatIntensity !== undefined ? config.heatIntensity : 1.3);

    // Thermal Color Ramp Uniforms
    gl.uniform3fv(this.locations.crustDark, hexToRgbVec(pal.crustDark));
    gl.uniform3fv(this.locations.crustLight, hexToRgbVec(pal.crustLight));
    gl.uniform3fv(this.locations.coolingCrimson, hexToRgbVec(pal.coolingCrimson));
    gl.uniform3fv(this.locations.lavaOrange, hexToRgbVec(pal.lavaOrange));
    gl.uniform3fv(this.locations.lavaGold, hexToRgbVec(pal.lavaGold));
    gl.uniform3fv(this.locations.coreHot, hexToRgbVec(pal.coreHot));
    gl.uniform3fv(this.locations.highlight, hexToRgbVec(pal.highlight));

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return this.canvas;
  }
}
