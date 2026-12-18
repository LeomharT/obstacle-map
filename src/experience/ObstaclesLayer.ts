import type Experience from '.';
import { obstacles_blocked, obstacles_lethal } from '../data/obstacles';
import { decodeObstacles } from './utils/decode';

const point_blocked = await decodeObstacles(obstacles_blocked.msg.data, obstacles_blocked.msg.count);
const point_lethal = await decodeObstacles(obstacles_lethal.msg.data, obstacles_lethal.msg.count);

export default class ObstaclesLayer {
  static BLOCK_COLOR = 0x40e4d424;
  static LETHAL_COLOR = 0xff0000ff;

  constructor(exp: Experience) {
    this._exp = exp;

    const meta = this._exp.mapMeta;

    this._imageData = new ImageData(meta.width, meta.height);
    this._pixels = new Uint32Array(this._imageData.data.buffer);

    this.canvas = this._setupCanvas();
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;

    this._drawObstacles();
  }

  private _exp: Experience;

  public canvas: HTMLCanvasElement;

  private ctx: CanvasRenderingContext2D;

  private _imageData: ImageData | null;

  private _pixels: Uint32Array | null;

  private _cells = {
    blocked: point_blocked,
    lethal: point_lethal,
  };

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

  private _drawObstacles() {
    if (!this._pixels || !this._imageData) return;

    console.time('Render obstracles');

    const { width, height } = this._exp.mapMeta;

    this._pixels.fill(0);

    for (let i = 0; i < this._cells.blocked.length; i++) {
      const cell = this._cells.blocked[i];

      const col = cell % width;
      const row = (cell / width) | 0;

      this._pixels[(height - 1 - row) * width + col] = ObstaclesLayer.BLOCK_COLOR;
    }

    for (let i = 0; i < this._cells.lethal.length; i++) {
      const cell = this._cells.lethal[i];

      const col = cell % width;
      const row = (cell / width) | 0;

      this._pixels[(height - 1 - row) * width + col] = ObstaclesLayer.LETHAL_COLOR;
    }

    this.ctx.putImageData(this._imageData, 0, 0);

    console.timeEnd('Render obstracles');
  }

  public updateTransform() {
    const { x, y, scale } = this._exp.transform;
    this.canvas.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  public destory = () => {
    this.canvas.width = 0;
    this.canvas.height = 0;

    this._imageData = null;
    this._pixels = null;

    this.canvas.remove();
  };
}
