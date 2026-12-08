import type { FolderApi } from 'tweakpane';
import type Experience from '.';
import pathData from '../assets/json/jiaoyegongyuan091101.path.json' with { type: 'json' };
import { obstacles_blocked } from '../data/obstacles';
import { decodeObstacles } from './utils/decode';
import { worldToPixel } from './utils/map';

const ROBOT_HEADING_PATH =
  'M21.9096 12.9548L4.58551 21.0865C4.48679 21.1232 4.37961 21.1308 4.27671 21.1083C4.17382 21.0859 4.07954 21.0343 4.00507 20.9599C3.9306 20.8854 3.87907 20.7911 3.85662 20.6882C3.83417 20.5853 3.84173 20.4782 3.8784 20.3794L6.35328 12.9548L3.8784 5.53019C3.84173 5.43147 3.83417 5.32429 3.85662 5.2214C3.87907 5.1185 3.9306 5.02422 4.00507 4.94975C4.07954 4.87528 4.17382 4.82376 4.27671 4.8013C4.37961 4.77885 4.48679 4.78641 4.58551 4.82308L21.9096 12.9548Z';
const headingPath = new Path2D(ROBOT_HEADING_PATH);

const data = obstacles_blocked.msg.data;

const point_blocked = await decodeObstacles(data, obstacles_blocked.msg.count);

export default class RobotMapLayer {
  constructor(exp: Experience) {
    this._exp = exp;

    this._gui = this._setupGui();
    this.canvas = this._setupCanvas();
    this._trajectoryPath = this._setupTrajectory();
    this._anchor = this._setupAnchor();
  }

  private _exp: Experience;

  private _gui: FolderApi;

  public canvas: HTMLCanvasElement;

  public get ctx() {
    return this.canvas.getContext('2d') as CanvasRenderingContext2D;
  }

  private _trajectoryPath: Path2D;

  private _anchor: {
    start: { x: number; y: number };
    end: { x: number; y: number };
  };

  // prettier-ignore
  public robot = {
    shadowColor  : 'oklch(92.9% 0.013 255.508)',
    shadowBlur   : 26,
    shadowOffsetX: 0,
    shadowOffsetY: 18,
    x            : 5130,
    y            : 5015,
    yaw          : 0,
  };

  private _setupCanvas() {
    const canvas = document.createElement('canvas');
    canvas.style.pointerEvents = 'none';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    return canvas;
  }

  private _setupGui() {
    const mapMeta = this._exp.mapMeta;

    const gui = this._exp.pane.addFolder({ title: '🤖 Robot Map' });
    gui.addBinding(this.robot, 'shadowColor', { color: { type: 'int' } }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowBlur', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowOffsetX', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowOffsetY', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'x', { step: 1, min: 0, max: mapMeta.width }).on('change', this.render);
    gui.addBinding(this.robot, 'y', { step: 1, min: 0, max: mapMeta.height }).on('change', this.render);
    gui.addBinding(this.robot, 'yaw', { step: 0.01, min: -Math.PI, max: Math.PI }).on('change', this.render);
    return gui;
  }

  private _setupTrajectory() {
    const trajectoryPath = new Path2D();

    pathData.path.forEach((value, index) => {
      const point = worldToPixel(value[0], value[1], this._exp.mapMeta);
      if (index === 0) {
        trajectoryPath.moveTo(point.x, point.y);
      } else {
        trajectoryPath.lineTo(point.x, point.y);
      }
    });
    return trajectoryPath;
  }

  private _setupAnchor() {
    return {
      start: worldToPixel(
        pathData.path[pathData.path.length - 1][0],
        pathData.path[pathData.path.length - 1][1],
        this._exp.mapMeta,
      ),
      end: worldToPixel(pathData.path[0][0], pathData.path[0][1], this._exp.mapMeta),
    };
  }

  public resize() {
    this.canvas.width = this._exp.sizes.width * this._exp.sizes.pixelRatio;
    this.canvas.height = this._exp.sizes.height * this._exp.sizes.pixelRatio;

    this.canvas.style.width = this._exp.sizes.width + 'px';
    this.canvas.style.height = this._exp.sizes.height + 'px';
  }

  private _clean() {
    this.ctx.save();

    this.ctx.resetTransform();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.restore();
  }

  private _drawRobot(x: number, y: number, theta: number = 0) {
    const ctx = this.ctx;
    const { sizes, transform } = this._exp;

    const scale = sizes.pixelRatio * transform.scale;

    ctx.save();

    ctx.setTransform(scale, 0, 0, scale, transform.x * sizes.pixelRatio, transform.y * sizes.pixelRatio);

    // Translate to map position
    ctx.translate(x, y);

    // SafetyDistance
    ctx.save();

    ctx.lineWidth = 1;
    ctx.setLineDash([8, 4]);
    ctx.fillStyle = 'oklch(96.8% 0.007 247.896 / 80%)';
    ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';

    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Robot size
    ctx.save();

    const radius = 18;

    ctx.fillStyle = 'oklch(86.9% 0.022 252.894)';
    ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';
    ctx.lineWidth = 2;
    ctx.shadowColor = this.robot.shadowColor;
    ctx.shadowBlur = this.robot.shadowBlur * scale;
    ctx.shadowOffsetX = this.robot.shadowOffsetX * scale;
    ctx.shadowOffsetY = this.robot.shadowOffsetY * scale;

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Cancel the shadow above
    ctx.shadowColor = 'transparent';
    ctx.stroke();

    ctx.restore();

    // Robot heading
    ctx.save();
    const dx = 22;
    const dy = 26;

    ctx.rotate(theta);
    ctx.translate(-dx / 2, -dy / 2);
    ctx.fillStyle = 'oklch(55.4% 0.046 257.417)';
    ctx.strokeStyle = 'oklch(12.9% 0.042 264.695)';
    ctx.lineWidth = 2;
    ctx.fill(headingPath);
    ctx.restore();

    ctx.restore();
  }

  private _drawTrajectory() {
    const scale = this._exp.transform.scale * this._exp.sizes.pixelRatio;

    this.ctx.save();

    this.ctx.setTransform(
      scale,
      0,
      0,
      scale,
      this._exp.transform.x * this._exp.sizes.pixelRatio,
      this._exp.transform.y * this._exp.sizes.pixelRatio,
    );

    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.beginPath();
    this.ctx.strokeStyle = 'oklch(26.2% 0.051 172.552 / 20%)';
    this.ctx.lineWidth = 9;
    this.ctx.stroke(this._trajectoryPath);

    this.ctx.beginPath();

    this.ctx.strokeStyle = 'oklch(69.6% 0.17 162.48)';
    this.ctx.lineWidth = 3;
    this.ctx.stroke(this._trajectoryPath);

    this.ctx.restore();
  }

  private _drawAnchor(x: number, y: number, color: string) {
    const scale = this._exp.transform.scale * this._exp.sizes.pixelRatio;

    const anchorWidth = 3 / this._exp.transform.scale;
    const anchorRadius = 15 / this._exp.transform.scale;
    const anchorRadius2 = 10 / this._exp.transform.scale;

    this.ctx.save();

    this.ctx.setTransform(
      scale,
      0,
      0,
      scale,
      this._exp.transform.x * this._exp.sizes.pixelRatio,
      this._exp.transform.y * this._exp.sizes.pixelRatio,
    );

    this.ctx.fillStyle = 'white';
    this.ctx.lineWidth = anchorWidth;

    this.ctx.beginPath();
    this.ctx.arc(x, y, anchorRadius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.beginPath();
    this.ctx.strokeStyle = color;

    this.ctx.arc(x, y, anchorRadius2, 0, Math.PI * 2);
    this.ctx.stroke();

    this.ctx.restore();
  }

  private _drawObstaclesBlock() {
    const scale = this._exp.transform.scale * this._exp.sizes.pixelRatio;

    const col0 = 0;
    const row0 = 0;
    const { width, height } = this._exp.mapMeta;

    this.ctx.save();
    this.ctx.fillStyle = 'rgba(36, 212, 228, 0.25)';

    this.ctx.transform(
      scale,
      0,
      0,
      scale,
      this._exp.transform.x * this._exp.sizes.pixelRatio,
      this._exp.transform.y * this._exp.sizes.pixelRatio,
    );

    for (const cell of point_blocked) {
      const col = cell % width;
      const row = Math.floor(cell / width);
      const x = col0 + col;
      const y = height - 1 - (row0 + row);
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      this.ctx.fillRect(x, y, 1, 1);
    }

    this.ctx.restore();
  }

  public render = () => {
    // Clean last frame
    this._clean();

    // Draw trajectory
    this._drawTrajectory();

    // Draw obstacles layer
    // this._drawObstaclesBlock();

    // Draw trajectory start\end point
    this._drawAnchor(this._anchor.start.x, this._anchor.start.y, 'oklch(69.6% 0.17 162.48)');
    this._drawAnchor(this._anchor.end.x, this._anchor.end.y, 'oklch(70.5% 0.213 47.604)');

    // Draw robot
    this._drawRobot(this.robot.x, this.robot.y, this.robot.yaw);
  };
}
