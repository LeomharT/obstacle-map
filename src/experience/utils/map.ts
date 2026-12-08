import type { MapMeta } from '../types';

export function worldToPixel(x: number, y: number, meta: MapMeta) {
  const { origin, resolution, height } = meta;

  return {
    x: (x - origin[0]) / resolution,
    y: height - (y - origin[1]) / resolution,
  };
}

export function pixelToWorld(x: number, y: number, meta: MapMeta) {
  const { origin, resolution, height } = meta;

  return {
    x: origin[0] + x * resolution,
    y: origin[1] + (height - y) * resolution,
  };
}
