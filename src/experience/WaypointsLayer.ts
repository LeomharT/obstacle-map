import Konva from 'konva';
import type Experience from '.';

export type Waypoint = {
  type: 'point' | 'route';
  position: Konva.Vector2d;
};

Konva.pixelRatio = Math.min(2, devicePixelRatio);
Konva.autoDrawEnabled = false;

export default class WaypointsLayer {
  constructor(exp: Experience) {
    this._exp = exp;

    this.container = this._setupContainer();
    this.stage = this._setupStage();
    this.layer = this._setupLayer();
    this.selection = this._setupSelection();

    this.waypoints = [{ type: 'point', position: { x: 5248.297403619198, y: 5130.709677419354 } }];
    this._drawWaypoints();
  }

  private _exp: Experience;

  public container: HTMLDivElement;

  public stage: Konva.Stage;

  public layer: Konva.Layer;

  public startCoord = {
    x: 0,
    y: 0,
  };

  public waypoints: Waypoint[] = [];

  public selected: Konva.Node[] = [];

  public selectionCoord: Konva.Vector2d | null = null;

  public selection: Konva.Rect;

  private _setupContainer() {
    const container = document.createElement('div');
    container.id = 'waypoints-layer';
    container.style.position = 'absolute';
    container.style.inset = '0';

    return container;
  }

  private _setupStage() {
    // prettier-ignore
    const stage = new Konva.Stage({
      container      : this.container,
      width          : this._exp.sizes.width,
      height         : this._exp.sizes.height,
      draggable      : false,
    });

    return stage;
  }

  private _setupLayer() {
    const layer = new Konva.Layer({
      x: 0,
      y: 0,
      draggable: false,
      clearBeforeDraw: true,
    });
    this.stage.add(layer);

    return layer;
  }

  private _setupSelection() {
    const rect = new Konva.Rect({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      visible: false,
      listening: false,
      strokeWidth: 1,
      strokeScaleEnabled: false,
      strokeEnabled: true,
      fill: 'oklch(82.8% 0.111 230.318 / 20%)',
      stroke: 'oklch(68.5% 0.169 237.323)',
    });
    this.layer.add(rect);

    return rect;
  }

  private _drawWaypoints() {
    if (!this.waypoints.length) return;

    for (const w of this.waypoints) {
      const { position } = w;

      // prettier-ignore
      const rect = new Konva.Rect({
        name              : 'waypoints',
        width             : 64,
        height            : 64,
        fill              : 'oklch(90.1% 0.058 230.902 / 50%)',
        stroke            : 'oklch(90.1% 0.058 230.902)',
        strokeScaleEnabled: false,
        strokeEnabled     : false,
        strokeWidth       : 1,
        draggable         : true,
        shadowEnabled     : false,
        ...position,
      });

      const canvas = this.layer.getNativeCanvasElement();

      rect.on('pointerenter', () => {
        canvas.style.cursor = 'move';
      });

      rect.on('pointerleave', () => {
        canvas.style.cursor = '';
      });

      rect.on('dragmove', () => {
        this.layer.batchDraw();
      });

      this.layer.add(rect);
    }
  }

  public updateTrasnform() {
    this.layer.setAttrs({
      x: this._exp.transform.x,
      y: this._exp.transform.y,
      scaleX: this._exp.transform.scale,
      scaleY: this._exp.transform.scale,
    });

    this.layer.draw();
  }

  public updateSelection() {
    if (!this.selectionCoord) return;
    const { x, y } = this.selectionCoord;

    const pointer = this.layer.getRelativePointerPosition();
    if (!pointer) return;

    // Update selection area
    this.selection.setAttrs({
      x: Math.min(x, pointer.x),
      y: Math.min(y, pointer.y),
      width: Math.abs(pointer.x - x),
      height: Math.abs(pointer.y - y),
      visible: true,
    });

    // Intersect with scene
    const bbox = this.selection.getClientRect({ relativeTo: this.stage, skipStroke: true });

    let currentSelected: Konva.Node[] = [];
    if (bbox.width >= 3 && bbox.height >= 3) {
      currentSelected = this.layer.find('.waypoints').filter((node) => {
        if (!node.isVisible()) return false;
        const bound = node.getClientRect({
          relativeTo: this.stage,
          skipStroke: true,
          skipShadow: true,
        });
        return Konva.Util.haveIntersection(bbox, bound);
      });
    }

    this.setSelected(currentSelected);

    this.layer.draw();
  }

  public setSelected(nodes: Konva.Node[]) {
    const prev = new Set(this.selected);
    const next = new Set(nodes);

    for (const node of prev) {
      if (!next.has(node) && node instanceof Konva.Rect) {
        node.strokeEnabled(false);
      }
    }

    for (const node of next) {
      if (!prev.has(node) && node instanceof Konva.Rect) {
        node.strokeEnabled(true);
      }
    }

    this.selected = nodes;
  }

  public cancelSelection() {
    this.selection.setAttrs({
      visible: false,
    });
    this.selectionCoord = null;
    this.layer.draw();
  }

  public resize = () => {
    this.stage.setSize({
      width: this._exp.sizes.width,
      height: this._exp.sizes.height,
    });
  };

  public destory() {
    this.stage.destroy();
    this.container.remove();
  }
}
