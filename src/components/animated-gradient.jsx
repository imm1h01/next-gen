"use client";

import { useEffect, useRef, useState } from "react";

const SHAPE_INDEX = {
  Checks: 0,
  Stripes: 1,
  Edge: 2,
};

// These presets keep the original component API while using the project's
// twilight violet, lavender, and bubblegum-pink palette by default.
const PRESETS = {
  Aurora: {
    color1: "#190922",
    color2: "#8200db",
    color3: "#f788d2",
    rotation: -38,
    proportion: 62,
    scale: 0.68,
    speed: 13,
    distortion: 32,
    swirl: 76,
    swirlIterations: 9,
    softness: 96,
    offset: 120,
    shape: "Edge",
    shapeSize: 52,
  },
  Oceanic: {
    color1: "#190922",
    color2: "#2c91af",
    color3: "#b26bf5",
    rotation: 12,
    proportion: 68,
    scale: 0.54,
    speed: 10,
    distortion: 18,
    swirl: 55,
    swirlIterations: 10,
    softness: 90,
    offset: 80,
    shape: "Checks",
    shapeSize: 35,
  },
  Amber: {
    color1: "#26072c",
    color2: "#b036a4",
    color3: "#ff9147",
    rotation: 118,
    proportion: 76,
    scale: 0.78,
    speed: 17,
    distortion: 22,
    swirl: 58,
    swirlIterations: 8,
    softness: 94,
    offset: 180,
    shape: "Stripes",
    shapeSize: 42,
  },
  Toxic: {
    color1: "#190922",
    color2: "#8200db",
    color3: "#58df8c",
    rotation: -86,
    proportion: 56,
    scale: 0.52,
    speed: 19,
    distortion: 46,
    swirl: 90,
    swirlIterations: 12,
    softness: 82,
    offset: -60,
    shape: "Edge",
    shapeSize: 26,
  },
  Ghost: {
    color1: "#271334",
    color2: "#b977f8",
    color3: "#f3e8ff",
    rotation: 42,
    proportion: 52,
    scale: 0.36,
    speed: 8,
    distortion: 10,
    swirl: 30,
    swirlIterations: 5,
    softness: 100,
    offset: 0,
    shape: "Checks",
    shapeSize: 58,
  },
};

const DEFAULT_CONFIG = { preset: "Aurora" };

const NOISE_DATA_URI =
  'url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwBAMAAAClLOS0AAAAElBMVEUAAAAAAAAAAAAAAAAAAAAAAADgKxmiAAAABnRSTlMCCgkGBAVJOAVJAAAASklEQVQ4y2NgGAWjYBSMglEwCgY/YGRgZBQUYmJiZGQEkYwMjIyMgoKCjIyMIJKBgRFIMjIyAklGRkYGRkFBYEcwMDIyMjAOUQAA1I4HwVwZAkYAAAAASUVORK5CYII=")';

/**
 * A self-contained WebGL2 gradient. `config` accepts the original preset API
 * or `{ preset: "custom", color1, color2, color3, ... }` for a custom sky.
 */
export function AnimatedGradient({
  config = DEFAULT_CONFIG,
  noise,
  radius = "0px",
  style,
  className = "",
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [hasWebGLError, setHasWebGLError] = useState(false);

  const params = resolveGradientConfig(config);
  const {
    color1: gradientColor1,
    color2: gradientColor2,
    color3: gradientColor3,
    rotation,
    proportion,
    scale,
    speed,
    distortion,
    swirl,
    swirlIterations,
    softness,
    offset,
    shape: shapeName,
    shapeSize,
  } = params;
  const backgroundImage = createFallbackBackground(params);

  useEffect(() => {
    if (hasWebGLError) return undefined;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    let gl;
    let vertexShader;
    let fragmentShader;
    let program;
    let positionBuffer;
    let resizeObserver;
    let frameId;
    let stopped = false;
    let pixelRatio = 1;

    const stopAnimation = () => {
      stopped = true;
      if (frameId !== undefined) {
        window.cancelAnimationFrame(frameId);
      }
    };

    const onContextLost = (event) => {
      event.preventDefault();
      stopAnimation();
      setHasWebGLError(true);
    };

    const cleanup = () => {
      stopAnimation();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onContextLost);

      if (gl) {
        if (positionBuffer) gl.deleteBuffer(positionBuffer);
        if (program) gl.deleteProgram(program);
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
      }
    };

    const resize = () => {
      if (!gl) return;

      const width = Math.max(1, Math.floor(container.clientWidth));
      const height = Math.max(1, Math.floor(container.clientHeight));
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
      });

      if (!gl) throw new Error("WebGL2 is unavailable");

      vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      program = gl.createProgram();
      if (!program) throw new Error("Could not create the WebGL program");

      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "Could not link the WebGL program");
      }

      const positionLocation = gl.getAttribLocation(program, "a_position");
      if (positionLocation < 0) throw new Error("Could not find the position attribute");

      positionBuffer = gl.createBuffer();
      if (!positionBuffer) throw new Error("Could not create the WebGL position buffer");

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      const uniforms = {
        time: gl.getUniformLocation(program, "u_time"),
        resolution: gl.getUniformLocation(program, "u_resolution"),
        pixelRatio: gl.getUniformLocation(program, "u_pixelRatio"),
        scale: gl.getUniformLocation(program, "u_scale"),
        rotation: gl.getUniformLocation(program, "u_rotation"),
        color1: gl.getUniformLocation(program, "u_color1"),
        color2: gl.getUniformLocation(program, "u_color2"),
        color3: gl.getUniformLocation(program, "u_color3"),
        proportion: gl.getUniformLocation(program, "u_proportion"),
        softness: gl.getUniformLocation(program, "u_softness"),
        shape: gl.getUniformLocation(program, "u_shape"),
        shapeScale: gl.getUniformLocation(program, "u_shapeScale"),
        distortion: gl.getUniformLocation(program, "u_distortion"),
        swirl: gl.getUniformLocation(program, "u_swirl"),
        swirlIterations: gl.getUniformLocation(program, "u_swirlIterations"),
      };

      const color1 = parseColor(gradientColor1);
      const color2 = parseColor(gradientColor2);
      const color3 = parseColor(gradientColor3);
      const shape = SHAPE_INDEX[shapeName] ?? SHAPE_INDEX.Edge;
      const startTime = window.performance.now();
      const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

      const render = (time) => {
        if (stopped) return;

        try {
          const elapsed = (time - startTime) / 1000;
          const speedMultiplier = (speed / 100) * 5;

          gl.useProgram(program);
          gl.uniform1f(uniforms.time, elapsed * speedMultiplier + offset * 0.01);
          gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
          gl.uniform1f(uniforms.pixelRatio, pixelRatio);
          gl.uniform1f(uniforms.scale, scale);
          gl.uniform1f(uniforms.rotation, (rotation * Math.PI) / 180);
          gl.uniform4f(uniforms.color1, color1[0], color1[1], color1[2], color1[3]);
          gl.uniform4f(uniforms.color2, color2[0], color2[1], color2[2], color2[3]);
          gl.uniform4f(uniforms.color3, color3[0], color3[1], color3[2], color3[3]);
          gl.uniform1f(uniforms.proportion, proportion / 100);
          gl.uniform1f(uniforms.softness, softness / 100);
          gl.uniform1f(uniforms.shape, shape);
          gl.uniform1f(uniforms.shapeScale, shapeSize / 100);
          gl.uniform1f(uniforms.distortion, distortion / 50);
          gl.uniform1f(uniforms.swirl, swirl / 100);
          gl.uniform1f(
            uniforms.swirlIterations,
            swirl === 0 ? 0 : swirlIterations
          );
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        } catch {
          stopAnimation();
          setHasWebGLError(true);
          return;
        }

        if (!prefersReducedMotion) {
          frameId = window.requestAnimationFrame(render);
        }
      };

      resize();
      resizeObserver = window.ResizeObserver ? new window.ResizeObserver(resize) : undefined;
      resizeObserver?.observe(container);
      window.addEventListener("resize", resize);
      canvas.addEventListener("webglcontextlost", onContextLost, { passive: false });

      if (prefersReducedMotion) {
        render(startTime);
      } else {
        frameId = window.requestAnimationFrame(render);
      }
    } catch {
      cleanup();
      setHasWebGLError(true);
      return undefined;
    }

    return cleanup;
  }, [
    distortion,
    gradientColor1,
    gradientColor2,
    gradientColor3,
    hasWebGLError,
    offset,
    proportion,
    rotation,
    scale,
    shapeName,
    shapeSize,
    softness,
    speed,
    swirl,
    swirlIterations,
  ]);

  const containerStyle = {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    borderRadius: radius,
    backgroundColor: params.color1,
    backgroundImage,
    ...style,
  };

  const noiseOverlay = noise?.opacity > 0 ? (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "inherit",
        pointerEvents: "none",
        opacity: Math.min(Math.max(noise.opacity / 2, 0), 1),
        backgroundImage: NOISE_DATA_URI,
        backgroundRepeat: "repeat",
        backgroundSize: `${Math.max(noise.scale ?? 1, 0.1) * 200}px`,
      }}
    />
  ) : null;

  // The CSS background already present on this element becomes the fallback
  // when a browser cannot create or retain a WebGL2 context.
  if (hasWebGLError) {
    return (
      <div aria-hidden="true" className={`absolute inset-0 overflow-hidden ${className}`} style={containerStyle}>
        {noiseOverlay}
      </div>
    );
  }

  return (
    <div ref={containerRef} aria-hidden="true" className={`absolute inset-0 overflow-hidden ${className}`} style={containerStyle}>
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
      {noiseOverlay}
    </div>
  );
}

export default AnimatedGradient;

function resolveGradientConfig(config) {
  const source = config && typeof config === "object" ? config : DEFAULT_CONFIG;
  const isCustom = source.preset === "custom" || source.color1 || source.color2 || source.color3;
  const selectedPreset = PRESETS[source.preset] || PRESETS.Aurora;
  const base = isCustom ? PRESETS.Aurora : selectedPreset;

  return {
    color1: validColor(source.color1, base.color1),
    color2: validColor(source.color2, base.color2),
    color3: validColor(source.color3, base.color3),
    rotation: finiteNumber(source.rotation, base.rotation),
    proportion: finiteNumber(source.proportion, base.proportion),
    scale: finiteNumber(source.scale, base.scale),
    speed: finiteNumber(source.speed, base.speed),
    distortion: finiteNumber(source.distortion, base.distortion),
    swirl: finiteNumber(source.swirl, base.swirl),
    swirlIterations: finiteNumber(source.swirlIterations, base.swirlIterations),
    softness: finiteNumber(source.softness, base.softness),
    offset: finiteNumber(source.offset, base.offset),
    shape: SHAPE_INDEX[source.shape] === undefined ? base.shape : source.shape,
    shapeSize: finiteNumber(source.shapeSize, base.shapeSize),
  };
}

function validColor(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function finiteNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function createFallbackBackground({ color1, color2, color3, rotation }) {
  return [
    `radial-gradient(circle at 78% 18%, ${color3} 0%, transparent 54%)`,
    `radial-gradient(circle at 12% 88%, ${color2} 0%, transparent 62%)`,
    `linear-gradient(${rotation}deg, ${color1} 0%, ${color2} 58%, ${color3} 135%)`,
  ].join(", ");
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create a WebGL shader");

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "Could not compile a WebGL shader";
    gl.deleteShader(shader);
    throw new Error(message);
  }

  return shader;
}

function parseColor(color) {
  const hex = color.replace("#", "").trim();

  if (/^[0-9a-f]{3,4}$/i.test(hex)) {
    const parts = hex.split("").map((part) => parseInt(part + part, 16) / 255);
    return [parts[0], parts[1], parts[2], parts[3] ?? 1];
  }

  if (/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) {
    return [
      parseInt(hex.slice(0, 2), 16) / 255,
      parseInt(hex.slice(2, 4), 16) / 255,
      parseInt(hex.slice(4, 6), 16) / 255,
      hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
    ];
  }

  const rgbMatch = color.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
  if (rgbMatch) {
    return [
      Number(rgbMatch[1]) / 255,
      Number(rgbMatch[2]) / 255,
      Number(rgbMatch[3]) / 255,
      rgbMatch[4] === undefined ? 1 : Number(rgbMatch[4]),
    ];
  }

  const hslMatch = color.match(
    /^hsla?\(\s*([+-]?[\d.]+)(?:deg)?\s*(?:,|\s+)\s*([\d.]+)%\s*(?:,|\s+)\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+))?\s*\)$/i
  );
  if (hslMatch) {
    const [red, green, blue] = hslToRgb(
      ((Number(hslMatch[1]) % 360) + 360) % 360 / 360,
      Number(hslMatch[2]) / 100,
      Number(hslMatch[3]) / 100
    );
    return [red, green, blue, hslMatch[4] === undefined ? 1 : Number(hslMatch[4])];
  }

  // Custom configurations are normally hex values. If a CSS color cannot be
  // parsed for WebGL, retain the palette's dark-violet base instead of failing.
  return [25 / 255, 9 / 255, 34 / 255, 1];
}

function hslToRgb(hue, saturation, lightness) {
  if (saturation === 0) return [lightness, lightness, lightness];

  const hueToChannel = (p, q, t) => {
    const wrapped = (t + 1) % 1;
    if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
    if (wrapped < 1 / 2) return q;
    if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
    return p;
  };
  const q = lightness < 0.5
    ? lightness * (1 + saturation)
    : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;

  return [
    hueToChannel(p, q, hue + 1 / 3),
    hueToChannel(p, q, hue),
    hueToChannel(p, q, hue - 1 / 3),
  ];
}

const VERTEX_SHADER = `#version 300 es
in vec4 a_position;

void main() {
  gl_Position = a_position;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform float u_time;
uniform float u_pixelRatio;
uniform vec2 u_resolution;
uniform float u_scale;
uniform float u_rotation;
uniform vec4 u_color1;
uniform vec4 u_color2;
uniform vec4 u_color3;
uniform float u_proportion;
uniform float u_softness;
uniform float u_shape;
uniform float u_shapeScale;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_swirlIterations;

out vec4 fragColor;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec2 rotateUv(vec2 uv, float angle) {
  return mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * uv;
}

float randomValue(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = randomValue(i);
  float b = randomValue(i + vec2(1.0, 0.0));
  float c = randomValue(i + vec2(0.0, 1.0));
  float d = randomValue(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec4 blendColors(vec4 c1, vec4 c2, vec4 c3, float mixer, float edgeWidth, float edgeBlur) {
  vec3 color1 = c1.rgb * c1.a;
  vec3 color2 = c2.rgb * c2.a;
  vec3 color3 = c3.rgb * c3.a;
  float r1 = smoothstep(0.0 + 0.35 * edgeWidth, 0.7 - 0.35 * edgeWidth + 0.5 * edgeBlur, mixer);
  float r2 = smoothstep(0.3 + 0.35 * edgeWidth, 1.0 - 0.35 * edgeWidth + edgeBlur, mixer);
  vec3 blendedColor = mix(mix(color1, color2, r1), color3, r2);
  float opacity = mix(mix(c1.a, c2.a, r1), c3.a, r2);
  return vec4(blendedColor, opacity);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float t = 0.5 * u_time;
  float noiseScale = 0.0005 + 0.006 * u_scale;

  uv -= 0.5;
  uv *= noiseScale * u_resolution;
  uv = rotateUv(uv, u_rotation * 0.5 * PI);
  uv /= u_pixelRatio;
  uv += 0.5;

  float n1 = valueNoise(uv + t);
  float n2 = valueNoise(uv * 2.0 - t);
  float angle = n1 * TWO_PI;
  uv.x += 4.0 * u_distortion * n2 * cos(angle);
  uv.y += 4.0 * u_distortion * n2 * sin(angle);

  float iterations = ceil(clamp(u_swirlIterations, 1.0, 30.0));
  for (float i = 1.0; i <= iterations; i++) {
    uv.x += clamp(u_swirl, 0.0, 2.0) / i * cos(t + i * 1.5 * uv.y);
    uv.y += clamp(u_swirl, 0.0, 2.0) / i * cos(t + i * uv.x);
  }

  float proportion = clamp(u_proportion, 0.0, 1.0);
  float shape;
  float mixer;

  if (u_shape < 0.5) {
    vec2 checksUv = uv * (0.5 + 3.5 * u_shapeScale);
    shape = 0.5 + 0.5 * sin(checksUv.x) * cos(checksUv.y);
    mixer = shape + 0.48 * sign(proportion - 0.5) * pow(abs(proportion - 0.5), 0.5);
  } else if (u_shape < 1.5) {
    vec2 stripesUv = uv * (0.25 + 3.0 * u_shapeScale);
    float f = fract(stripesUv.y);
    shape = smoothstep(0.0, 0.55, f) * smoothstep(1.0, 0.45, f);
    mixer = shape + 0.48 * sign(proportion - 0.5) * pow(abs(proportion - 0.5), 0.5);
  } else {
    float edge = 1.0 - uv.y;
    edge -= 0.5;
    edge /= noiseScale * u_resolution.y;
    edge += 0.5;
    float shapeScaling = 0.2 * (1.0 - u_shapeScale);
    shape = smoothstep(0.45 - shapeScaling, 0.55 + shapeScaling, edge + 0.3 * (proportion - 0.5));
    mixer = shape;
  }

  vec4 color = blendColors(
    u_color1,
    u_color2,
    u_color3,
    mixer,
    1.0 - clamp(u_softness, 0.0, 1.0),
    0.01 + 0.01 * u_scale
  );

  fragColor = vec4(color.rgb, color.a);
}`;
