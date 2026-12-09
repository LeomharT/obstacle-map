import type Experience from '.';
import { obstacles_blocked } from '../data/obstacles';
import { decodeObstacles } from './utils/decode';

const data = obstacles_blocked.msg.data;
const point_blocked = await decodeObstacles(data, obstacles_blocked.msg.count);

export default class ObstaclesLayer {
  constructor(exp: Experience) {
    this._exp = exp;

    this.canvas = this._setupCanvas();
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;

    this._drawObstaclesBlock(0x40e4d424);
  }

  private _exp: Experience;

  public canvas: HTMLCanvasElement;

  private ctx: CanvasRenderingContext2D;

  // prettier-ignore
  private _setupCanvas() {
    const { width, height } = this._exp.mapMeta;

    const canvas                       = document.createElement('canvas');
          canvas.id                    = 'obstacles-layer';
          canvas.width                 = width;
          canvas.height                = height;
          canvas.style.position        = 'absolute';
          canvas.style.left            = '0';
          canvas.style.top             = '0';
          canvas.style.pointerEvents   = 'none';
          canvas.style.width           = width + 'px';
          canvas.style.height          = height + 'px';
          canvas.style.transformOrigin = '0 0';
          canvas.style.imageRendering  = 'pixelated';

    return canvas;
  }

  private _drawObstaclesBlock(color: number) {
    const { width, height } = this._exp.mapMeta;

    const image = this.ctx.createImageData(width, height);
    const pixel = new Uint32Array(image.data.buffer);

    for (const cell of point_blocked) {
      const col = cell % width;
      const row = (cell / width) | 0;
      pixel[(height - 1 - row) * width + col] = color;
    }

    this.ctx.putImageData(image, 0, 0);
  }

  public updateTransform() {
    const { x, y, scale } = this._exp.transform;
    this.canvas.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
}
