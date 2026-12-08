import type { MapMeta } from '../types';

export function worldToPixel(x: number, y: number, meta: MapMeta) {
  const { origin, resolution, height } = meta;

  return {
    x: (x - origin[0]) / resolution,
    y: height - (y - origin[1]) / resolution,
  };
}
