// Herramientas de grabado compartidas por la firma y la portada.
import { clamp } from '../engine/math.js';

const paths = new Map();
export function path(d) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
}
export function line(c, d, ink, w) {
  c.lineWidth = w;
  c.strokeStyle = ink;
  c.stroke(typeof d === 'string' ? path(d) : d);
}
export function paint(c, d, color, outline, weight) {
  const shape = typeof d === 'string' ? path(d) : d;
  c.fillStyle = color;
  c.fill(shape, 'evenodd');
  if (outline) line(c, shape, outline, weight);
}
export function ellipse(c, x, y, rx, ry, ink, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.fillStyle = ink;
  c.fill();
}
export function grad(c, y0, y1, ...colors) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
export function star(c, x, y, r, color, rot = 0) {
  if (r < 0.1) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(r, r);
  paint(c, 'M0 -1.32 Q.12 -.15 1 0 Q.13 .12 0 1.32 Q-.13 .12 -1 0 Q-.12 -.15 0 -1.32Z', color);
  c.restore();
}
export function pop(x) {
  const t = clamp(x, 0, 1) - 1;
  return 1 + t*t*(2.5*t + 1.5);
}
