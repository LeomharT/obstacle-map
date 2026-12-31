import type { FolderApi } from 'tweakpane';
import type Experience from '.';
import pathData from '../assets/json/guiwangmain.path.json' with { type: 'json' };
import { worldToPixel } from './utils/map';

const ROBOT_HEADING_PATH =
  'M21.9096 12.9548L4.58551 21.0865C4.48679 21.1232 4.37961 21.1308 4.27671 21.1083C4.17382 21.0859 4.07954 21.0343 4.00507 20.9599C3.9306 20.8854 3.87907 20.7911 3.85662 20.6882C3.83417 20.5853 3.84173 20.4782 3.8784 20.3794L6.35328 12.9548L3.8784 5.53019C3.84173 5.43147 3.83417 5.32429 3.85662 5.2214C3.87907 5.1185 3.9306 5.02422 4.00507 4.94975C4.07954 4.87528 4.17382 4.82376 4.27671 4.8013C4.37961 4.77885 4.48679 4.78641 4.58551 4.82308L21.9096 12.9548Z';
const headingPath = new Path2D(ROBOT_HEADING_PATH);

export default class RobotMapLayer {
  constructor(exp: Experience) {
    this._exp = exp;

    this._gui = this._setupGui();

    this.canvas = this._setupCanvas();
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;

    this._mappingTrajectoryPath = this._setupTrajectory();
    this._anchor = this._setupAnchor();
  }

  private _exp: Experience;

  private _gui: FolderApi;

  public canvas: HTMLCanvasElement;

  public ctx: CanvasRenderingContext2D;

  private _mappingTrajectoryPath: Path2D;

  private _anchor: {
    start: { x: number; y: number };
    end: { x: number; y: number };
  };

  public robot = {
    shadowColor: 'oklch(92.9% 0.013 255.508)',
    shadowBlur: 26,
    shadowOffsetX: 0,
    shadowOffsetY: 18,
    x: 47,
    y: 18,
    yaw: -0.76,
    trajectory: true,
    width: 2,
    height: 3,
  };

  // prettier-ignore
  private _setupCanvas() {
    const canvas                     = document.createElement('canvas');
          canvas.id                  = 'robot-map-layer';
          canvas.style.pointerEvents = 'none';
          canvas.style.position      = 'absolute';
          canvas.style.inset         = '0';
    return canvas;
  }

  private _setupGui() {
    const mapMeta = this._exp.mapMeta;

    const gui = this._exp.pane.addFolder({ title: '🤖 Robot Map' });
    gui.addBinding(this.robot, 'shadowColor', { color: { type: 'int' } }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowBlur', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowOffsetX', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'shadowOffsetY', { step: 1, min: 0, max: 100 }).on('change', this.render);
    gui.addBinding(this.robot, 'yaw', { step: 0.01, min: -Math.PI, max: Math.PI }).on('change', this.render);
    gui.addBinding(this.robot, 'trajectory').on('change', this.render);

    gui
      .addBinding(this.robot, 'x', {
        step: 1,
        min: mapMeta.origin[0],
        max: mapMeta.origin[0] + mapMeta.width * mapMeta.resolution,
      })
      .on('change', this.render);
    gui
      .addBinding(this.robot, 'y', {
        step: 1,
        min: mapMeta.origin[1],
        max: mapMeta.origin[1] + mapMeta.height * mapMeta.resolution,
      })
      .on('change', this.render);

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

  private _drawRobot() {
    const ctx = this.ctx;
    const { sizes, transform } = this._exp;

    const { x, y } = worldToPixel(this.robot.x, this.robot.y, this._exp.mapMeta);
    const theta = -this.robot.yaw;

    const scale = sizes.pixelRatio * transform.scale;
    const k = 1 / transform.scale;

    ctx.save();

    ctx.setTransform(scale, 0, 0, scale, transform.x * sizes.pixelRatio, transform.y * sizes.pixelRatio);

    // Translate to map position
    ctx.translate(x, y);

    // Convert the safety radius from meters to map pixels
    const safetyMeters = 1.5;
    const safetyRadius = safetyMeters / this._exp.mapMeta.resolution;

    ctx.save();

    ctx.lineWidth = k;
    ctx.setLineDash([8 * k, 4 * k]);
    ctx.fillStyle = 'oklch(96.8% 0.007 247.896 / 80%)';
    ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';

    ctx.beginPath();
    ctx.arc(0, 0, safetyRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Robot size
    ctx.save();

    const radius = 16 / this._exp.transform.scale;

    ctx.fillStyle = 'oklch(86.9% 0.022 252.894)';
    ctx.strokeStyle = 'oklch(37.2% 0.044 257.287)';
    ctx.lineWidth = 2 / this._exp.transform.scale;
    ctx.shadowColor = this.robot.shadowColor;
    ctx.shadowBlur = this.robot.shadowBlur * sizes.pixelRatio;
    ctx.shadowOffsetX = this.robot.shadowOffsetX * sizes.pixelRatio;
    ctx.shadowOffsetY = this.robot.shadowOffsetY * sizes.pixelRatio;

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
    ctx.scale(k, k);
    ctx.translate(-dx / 2, -dy / 2);
    ctx.fillStyle = 'oklch(55.4% 0.046 257.417)';
    ctx.strokeStyle = 'oklch(12.9% 0.042 264.695)';
    ctx.lineWidth = 2;
    ctx.fill(headingPath);
    ctx.restore();

    ctx.restore();
  }

  private _drawMappingTrajectory() {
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
    this.ctx.stroke(this._mappingTrajectoryPath);

    this.ctx.beginPath();

    this.ctx.strokeStyle = 'oklch(69.6% 0.17 162.48)';
    this.ctx.lineWidth = 3;
    this.ctx.stroke(this._mappingTrajectoryPath);

    this.ctx.restore();
  }

  private _drawAnchor(x: number, y: number, color: string) {
    const scale = this._exp.transform.scale * this._exp.sizes.pixelRatio;

    const anchorWidth = 3 / this._exp.transform.scale;
    const anchorRadius = 10 / this._exp.transform.scale;
    const anchorRadius2 = 8 / this._exp.transform.scale;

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

  public render = () => {
    // Clean last frame
    this._clean();

    if (this.robot.trajectory) {
      // Draw trajectory
      this._drawMappingTrajectory();

      // Draw trajectory start\end point
      this._drawAnchor(this._anchor.start.x, this._anchor.start.y, 'oklch(69.6% 0.17 162.48)');
      this._drawAnchor(this._anchor.end.x, this._anchor.end.y, 'oklch(70.5% 0.213 47.604)');
    }

    // Draw robot
    this._drawRobot();
  };

  public destory = () => {
    this.canvas.remove();
  };
}
