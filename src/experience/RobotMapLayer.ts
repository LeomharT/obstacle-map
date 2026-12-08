import type Experience from '.';

export default class RobotMapLayer {
  constructor(exp: Experience) {
    this._exp = exp;

    this.canvas = this._setupCanvas();
  }

  private _exp: Experience;

  public canvas: HTMLCanvasElement;

  private _setupCanvas() {
    const canvas = document.createElement('canvas');
    canvas.style.pointerEvents = 'none';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    return canvas;
  }

  public resize() {
    this.canvas.width = this._exp.sizes.width * this._exp.sizes.pixelRatio;
    this.canvas.height = this._exp.sizes.height * this._exp.sizes.pixelRatio;

    this.canvas.style.width = this._exp.sizes.width + 'px';
    this.canvas.style.height = this._exp.sizes.height + 'px';
  }
}
