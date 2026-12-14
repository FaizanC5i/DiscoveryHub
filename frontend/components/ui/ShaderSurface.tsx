"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

interface ShaderSurfaceProps {
  className?: string;
}

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

/*
 * A low-frequency aurora field: two drifting value-noise fields warped by a slow sine,
 * tinted with the current theme's atmosphere colours. Deliberately cheap: no loop over
 * dozens of octaves, no texture reads. Rendered on a half-resolution buffer scaled by DPR.
 */
const FRAGMENT_SHADER = `#version 300 es
precision mediump float;
out vec4 outColor;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform vec3 u_colorC;
uniform float u_theme;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amplitude * noise(p);
    p *= 2.03;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = uv * vec2(2.2, 1.4);
  float t = u_time * 0.02;
  float field = fbm(p + vec2(t, -t * 0.6) + fbm(p * 1.7 - t));
  float horizon = smoothstep(0.0, 1.0, uv.y);
  float glowA = smoothstep(0.55, 1.0, field) * (0.55 + 0.45 * horizon);
  float glowB = smoothstep(0.35, 0.9, fbm(p * 0.7 + t * 0.8)) * (1.0 - horizon * 0.6);
  vec3 color = mix(u_colorA, u_colorB, glowB);
  color = mix(color, u_colorC, glowA);
  float vignette = smoothstep(1.25, 0.35, distance(uv, vec2(0.5)));
  float alpha = clamp((glowA + glowB) * 0.6, 0.0, 0.55) * vignette;
  if (u_theme > 0.5) {
    alpha *= 1.15;
  }
  outColor = vec4(color * alpha, alpha);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const int = Number.parseInt(full, 16);
  return [((int >> 16) & 255) / 255, ((int >> 8) & 255) / 255, (int & 255) / 255];
}

function readThemeColors(): { a: [number, number, number]; b: [number, number, number]; c: [number, number, number]; dark: boolean } {
  const styles = getComputedStyle(document.documentElement);
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const read = (name: string, fallback: string) => {
    const raw = styles.getPropertyValue(name).trim();
    // Atmosphere tokens are rgba(); the shader only needs an approximate hue, so parse rgb.
    const match = raw.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const [r, g, b] = match[1].split(",").map((part) => Number.parseFloat(part));
      return [r / 255, g / 255, b / 255] as [number, number, number];
    }
    return hexToRgb(raw || fallback);
  };
  return {
    a: read("--atmosphere-1", dark ? "#7c40f0" : "#8647ff"),
    b: read("--atmosphere-2", dark ? "#2cc8bf" : "#57dcd3"),
    c: read("--atmosphere-3", dark ? "#420093" : "#bdaaff"),
    dark,
  };
}

/**
 * Decorative ambient shader. WebGL2 only, one context per instance, paused when the tab or
 * element is hidden, resolution-scaled for high DPI, and restored on context loss. If WebGL
 * is unavailable the component renders nothing and the CSS aurora remains (Tier 2).
 */
export function ShaderSurface({ className }: ShaderSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertex || !fragment) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "u_resolution");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uColorA = gl.getUniformLocation(program, "u_colorA");
    const uColorB = gl.getUniformLocation(program, "u_colorB");
    const uColorC = gl.getUniformLocation(program, "u_colorC");
    const uTheme = gl.getUniformLocation(program, "u_theme");

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors = readThemeColors();
    let width = 0;
    let height = 0;
    let frame = 0;
    let start = performance.now();
    let visible = true;
    let running = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      // Half-resolution buffer keeps the fill cheap; the shader is low-frequency.
      width = Math.max(1, Math.floor((rect.width * dpr) / 2));
      height = Math.max(1, Math.floor((rect.height * dpr) / 2));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uResolution, width, height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const render = (now: number) => {
      if (!running) return;
      const elapsed = reduceMotion ? 6 : (now - start) / 1000;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, elapsed);
      gl.uniform3fv(uColorA, colors.a);
      gl.uniform3fv(uColorB, colors.b);
      gl.uniform3fv(uColorC, colors.c);
      gl.uniform1f(uTheme, colors.dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduceMotion) frame = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (frame) cancelAnimationFrame(frame);
      start = performance.now() - 6000;
      frame = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      running = document.visibilityState === "visible" && visible;
      if (running) startLoop();
      else if (frame) cancelAnimationFrame(frame);
    };

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onVisibility();
    });
    intersection.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      colors = readThemeColors();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onContextLost = (event: Event) => {
      event.preventDefault();
      if (frame) cancelAnimationFrame(frame);
    };
    const onContextRestored = () => {
      window.location.reload();
    };
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    onVisibility();

    return () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("pointer-events-none size-full", className)} />;
}
