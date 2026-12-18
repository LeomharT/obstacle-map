import Konva from 'konva';
import { toast } from 'sonner';
import type Experience from '.';
import { pixelToWorld, worldToPixel } from './utils/map';

export type Waypoint = {
  id: string;
  position: Konva.Vector2d;
  yaw: number;
};

Konva.pixelRatio = Math.min(2, devicePixelRatio);
Konva.autoDrawEnabled = false;

export default class WaypointsLayer {
  private static readonly MIN_DISTANCE = 2;

  constructor(exp: Experience) {
    this._exp = exp;

    this.container = this._setupContainer();
    this.stage = this._setupStage();
    this.layer = this._setupLayer();
    this.selection = this._setupSelection();
    this.lines = this._setupLines();
    this.arrow = this._setupArrow();

    this.draft = this._initDraft();

    this.nodes = new Map();
    this.waypoints = [{ id: crypto.randomUUID(), position: { x: 10.097557575760732, y: -246.16730443097515 }, yaw: 0 }];
    this._initWaypoints();
  }

  private _exp: Experience;

  public draft: Konva.Group;

  public container: HTMLDivElement;

  public stage: Konva.Stage;

  public layer: Konva.Layer;

  public startCoord = {
    x: 0,
    y: 0,
  };

  public nodes: Map<string, Konva.Group>;

  public waypoints: Waypoint[] = [];

  public selected: Konva.Node[] = [];

  public selectionCoord: Konva.Vector2d | null = null;

  public selection: Konva.Rect;

  public lines: Konva.Line;

  public arrow: Konva.Arrow;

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

  private _setupLines() {
    const line = new Konva.Line({
      name: 'waypoint_connect',
      points: [],
      stroke: 'oklch(68.5% 0.169 237.323)',
      dashEnabled: true,
      dash: [6, 3],
      strokeScaleEnabled: true,
      strokeWidth: 2,
      lineJoin: 'round',
      lineCap: 'butt',
      listening: false,
    });
    this.layer.add(line);

    return line;
  }

  private _setupArrow() {
    const arrow = new Konva.Arrow({
      x: 0,
      y: 0,
      points: [0, 0, 64, 0],
      strokeWidth: 2,
      strokeScaleEnabled: true,
      pointerLength: 6,
      pointerWidth: 6,
      hitStrokeWidth: 16,
      dashEnabled: true,
      dash: [6, 3],
      stroke: 'oklch(68.5% 0.169 237.323)',
      fill: 'oklch(68.5% 0.169 237.323)',
      rotation: 0,
    });

    arrow.on('mousedown touchstart', (e) => {
      e.cancelBubble = true;
    });

    arrow.on('pointerdown', (e) => {
      if (e.evt.button !== 0) return;

      e.cancelBubble = true;
      arrow.setPointerCapture(e.pointerId);
    });

    arrow.on('pointermove', (e) => {
      if (!arrow.hasPointerCapture(e.pointerId)) return;

      this.updateYaw();
    });

    return arrow;
  }

  private _updateConnection() {
    const points: number[] = [];

    for (const w of this.waypoints) {
      const node = this.nodes.get(w.id);
      if (!node) continue;

      points.push(node.x(), node.y());
    }

    this.lines.setAttrs({ points });
    this.layer.batchDraw();
  }

  private _updateArrow() {
    const last = this.waypoints.at(-1);
    const group = last && this.nodes.get(last.id);

    if (!group) {
      this.arrow.remove();
      return;
    }

    if (this.arrow.getParent() === group) return;

    this.arrow.moveTo(group);
    this.arrow.rotation(last.yaw * (180 / Math.PI));
  }

  private _createWaypoint(waypoint: Waypoint) {
    const canvas = this.layer.getNativeCanvasElement();
    const position = worldToPixel(waypoint.position.x, waypoint.position.y, this._exp.mapMeta);

    const s = 128;

    const group = new Konva.Group({
      ...position,
      id: waypoint.id,
      name: 'waypoints',
      draggable: true,
      width: s,
      height: s,
    });
    group.on('pointerdown', (e) => {
      if (e.evt.button !== 2) e.cancelBubble = true;
    });
    group.on('pointerenter', () => {
      canvas.style.cursor = 'move';
    });
    group.on('pointerleave', () => {
      canvas.style.cursor = '';
    });

    group.on('dragmove', () => {
      this._updateConnection();
    });
    group.on('dragend', (e) => {
      const currPosition = e.target.position();
      const nextPosition = pixelToWorld(currPosition.x, currPosition.y, this._exp.mapMeta);

      if (this._isInRange(nextPosition, group.id())) {
        group.setPosition(worldToPixel(waypoint.position.x, waypoint.position.y, this._exp.mapMeta));
        this._updateConnection();

        toast.error(`Waypoints must be at least ${WaypointsLayer.MIN_DISTANCE} meters apart`);
        return;
      }

      waypoint.position = nextPosition;
    });

    const rect = new Konva.Rect({
      name: 'background',
      width: s,
      height: s,
      x: -s / 2,
      y: -s / 2,
      fill: 'transparent',
      stroke: 'oklch(90.1% 0.058 230.902)',
      strokeScaleEnabled: false,
      strokeEnabled: false,
      strokeWidth: 1,
      shadowEnabled: false,
      draggable: false,
    });

    const dot_bg = new Konva.Circle({
      radius: 8,
      fill: 'oklch(68.5% 0.169 237.323 / 20%)',
    });

    const dot = new Konva.Circle({
      radius: 4,
      strokeWidth: 2,
      strokeScaleEnabled: true,
      stroke: 'white',
      fill: 'oklch(68.5% 0.169 237.323)',
    });

    const stem = new Konva.Line({
      stroke: 'oklch(68.5% 0.169 237.323)',
      strokeWidth: 2,
      points: [0, 0, 0, -20],
    });

    const statusGroup = new Konva.Group({
      x: 0,
      y: -18 + -18,
    });

    const circle = new Konva.Circle({
      radius: 16,
      strokeWidth: 6,
      fill: 'white',
      stroke: 'oklch(68.5% 0.169 237.323)',
    });
    const r = circle.radius() - circle.strokeWidth() / 2;
    const text = String(this.waypoints.length);

    const status = new Konva.Text({
      text,
      align: 'center',
      verticalAlign: 'middle',
      x: -r,
      y: -r,
      width: r * 2,
      height: r * 2,
      fontFamily: 'Orbitron',
      fontStyle: 'bold',
      fontSize: text.length > 2 ? 12 : 14,
      listening: false,
      fill: 'oklch(68.5% 0.169 237.323)',
      wrap: 'none',
    });
    statusGroup.add(circle, status);

    group.add(rect, dot_bg, dot, stem, statusGroup);

    this.layer.add(group);
    this.nodes.set(waypoint.id, group);

    return group;
  }

  private _initWaypoints() {
    for (const w of this.waypoints) {
      this._createWaypoint(w);
    }

    this._updateConnection();
    this._updateArrow();

    this.layer.batchDraw();
  }

  private _isInRange(position: Konva.Vector2d, _id?: string) {
    return this.waypoints.some(({ position: target, id }) => {
      if (id === _id) return false;
      return Math.hypot(position.x - target.x, position.y - target.y) < WaypointsLayer.MIN_DISTANCE;
    });
  }

  private _initDraft() {
    const group = new Konva.Group();
    this.layer.add(group);
    return group;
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
    const currentSelected: Konva.Node[] = [];

    if (bbox.width >= 3 && bbox.height >= 3) {
      for (const node of this.nodes.values()) {
        const bound = node.getClientRect({
          relativeTo: this.stage,
          skipStroke: true,
          skipShadow: true,
        });

        if (Konva.Util.haveIntersection(bbox, bound)) currentSelected.push(node);
      }
    }

    this.setSelected(currentSelected);
    this.layer.draw();
  }

  public setSelected(nodes: Konva.Node[]) {
    const prev = new Set(this.selected);
    const next = new Set(nodes);

    for (const node of prev) {
      if (!next.has(node) && node instanceof Konva.Group) {
        node.findOne<Konva.Rect>('.background')?.strokeEnabled(false);
      }
    }

    for (const node of next) {
      if (!prev.has(node) && node instanceof Konva.Group) {
        node.findOne<Konva.Rect>('.background')?.strokeEnabled(true);
      }
    }

    this.selected = nodes;
  }

  public endSelection() {
    if (!this.selectionCoord) return;

    this.selection.visible(false);
    this.selectionCoord = null;
    this.layer.batchDraw();
  }

  public cancelSelection() {
    this.endSelection();
    this.setSelected([]);
    this.layer.batchDraw();
  }

  public addWaypoint() {
    const pointer = this.layer.getRelativePointerPosition();
    if (!pointer) return;

    const position = pixelToWorld(pointer.x, pointer.y, this._exp.mapMeta);

    if (this._isInRange(position)) {
      toast.error('Already has a waypoint in range');
      return;
    }

    const waypoint: Waypoint = {
      id: crypto.randomUUID(),
      position,
      yaw: 0,
    };

    this.waypoints.push(waypoint);

    this._createWaypoint(waypoint);
    this._updateConnection();
    this._updateArrow();

    this.layer.batchDraw();
  }

  public updateYaw() {
    const group = this.arrow.getParent();
    const waypoint = this.waypoints.at(-1);
    if (!group || !waypoint) return;

    // Use group relative position not layer
    const pointer = group.getRelativePointerPosition();
    if (!pointer) return;

    const { x, y } = pointer;

    // Already local position
    const yaw = Math.atan2(y, x);

    this.arrow.rotation(yaw * (180 / Math.PI));
    waypoint.yaw = yaw;

    this.layer.batchDraw();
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
