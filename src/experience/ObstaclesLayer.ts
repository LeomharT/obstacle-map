import type Experience from '.';
import { obstacles_lethal } from '../data/obstacles';
import { decodeObstacles } from './utils/decode';

// const point_blocked = await decodeObstacles(obstacles_blocked.msg.data, obstacles_blocked.msg.count);
const point_lethal = await decodeObstacles(obstacles_lethal.msg.data, obstacles_lethal.msg.count);

export default class LethalLayer {
  static COLOR = '#ef4444';

  constructor(exp: Experience) {
    this._exp = exp;

    this.canvas = this._setupCanvas();
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
  }

  private _exp: Experience;

  public canvas: HTMLCanvasElement;

  private ctx: CanvasRenderingContext2D;

  private _cells = {
    // blocked: point_blocked,
    lethal: point_lethal,
  };

  // prettier-ignore
  private _setupCanvas() {
    const { width, height, pixelRatio } = this._exp.sizes;

    const canvas                       = document.createElement('canvas');
          canvas.id                    = 'obstacles-layer';
          canvas.width                 = width * pixelRatio;
          canvas.height                = height * pixelRatio;
          canvas.style.position        = 'absolute';
          canvas.style.left            = '0';
          canvas.style.top             = '0';
          canvas.style.pointerEvents   = 'none';
          canvas.style.width           = width + 'px';
          canvas.style.height          = height + 'px';

    return canvas;
  }

  private _clear() {
    this.ctx.save();

    this.ctx.resetTransform();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.restore();
  }

  private _drawLethalObstacles() {
    this.ctx.save();

    const dpr = this._exp.sizes.pixelRatio;
    const { scale, x, y } = this._exp.transform;

    this.ctx.setTransform(scale * dpr, 0, 0, scale * dpr, x * dpr, y * dpr);

    const { width, height } = this._exp.mapMeta;

    this.ctx.fillStyle = LethalLayer.COLOR;

    for (let i = 0; i < this._cells.lethal.length; i++) {
      const cell = this._cells.lethal[i];

      const col = cell % width;
      const row = height - 1 - ((cell / width) | 0);

      this.ctx.fillRect(col, row, 1, 1);
    }

    this.ctx.restore();
  }

  public render() {
    this._clear();
    this._drawLethalObstacles();
  }

  public destory = () => {
    this.canvas.width = 0;
    this.canvas.height = 0;

    this.canvas.remove();
  };
}
