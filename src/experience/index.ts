import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import OpenSeadragon from 'openseadragon';
import { BladeApi, Pane } from 'tweakpane';
import BackgroundLayer from './BackgroundLayer';
import ObstaclesLayer from './ObstaclesLayer';
import RobotMapLayer from './RobotMapLayer';
import type { MapMeta } from './types';
import WaypointsLayer from './WaypointsLayer';

type FPSGraph = BladeApi & {
  begin: () => void;
  end: () => void;
};

export type InteractionMode = 'pan' | 'selection' | 'route';

const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(value, max));
};

export default class Experience {
  constructor(url: string, element: HTMLDivElement) {
    this._url = url;
    this._capturedId = null;

    this.element = element;

    this.pane = this._setupGui();

    this.viewer = this._setupViewer();
    this.robotMap = new RobotMapLayer(this);
    this.obstacles = new ObstaclesLayer(this);
    this.background = new BackgroundLayer(this);
    this.waypoints = this._setupWaypointsLayer();

    // this.element.append(this.obstacles.canvas);
    this.element.append(this.waypoints.container);
    this.element.append(this.robotMap.canvas);
  }

  private _url: string;

  private _capturedId: number | null;

  public element: HTMLElement;

  public viewer: OpenSeadragon.Viewer;

  public robotMap: RobotMapLayer;

  public obstacles: ObstaclesLayer;

  public background: BackgroundLayer;

  public waypoints: WaypointsLayer;

  public sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
    pixelRatio: Math.min(2, window.devicePixelRatio),
  };

  public transform = {
    x: 0,
    y: 0,
    scale: 1,
  };

  public startCoord = {
    x: 0,
    y: 0,
  };

  // prettier-ignore
  public mapMeta: MapMeta = {
    width     : 32034,
    height    : 9915,
    origin    : [-162.20000000000002, -44.6, 0.0],
    resolution: 0.0500000000,
  };

  public pane: Pane & { fpsGraph: FPSGraph };

  private mode: InteractionMode = 'pan';

  private _setupViewer() {
    // prettier-ignore
    const viewer = OpenSeadragon({
      tileSources              : this._url,
      element                  : this.element,
      drawer                   : ['webgl', 'canvas'],
      mouseNavEnabled          : false,
      keyboardNavEnabled       : false,
      imageSmoothingEnabled    : false,
      autoResize               : true,
      maxZoomLevel             : undefined,
      maxZoomPixelRatio        : 2,
      constrainDuringPan       : false,
      degrees                  : 0,
      animationTime            : 0,
      preserveImageSizeOnResize: true,
      showZoomControl          : false,
      showNavigationControl    : false,
      clickTimeThreshold       : 300,
      clickDistThreshold       : 5,
      gestureSettingsMouse     : {
        clickToZoom   : false,
        dblClickToZoom: false,
        dragToPan     : false,
        scrollToZoom  : false,
      },
    });
    viewer.canvas.style.outline = 'none';
    viewer.viewport.applyConstraints(true);

    viewer.addHandler('open', () => {
      console.log('DZI Loaded');
      this.element.prepend(this.background.elements.svg);
    });

    viewer.addHandler('open-failed', (e) => {
      console.error(e);
    });

    viewer.addHandler('update-viewport', () => {
      this.transform.scale = viewer.viewport.viewportToImageZoom(viewer.viewport.getZoom(true));

      const translate = viewer.viewport.pixelFromPoint(new OpenSeadragon.Point(0, 0), true);
      this.transform.x = translate.x;
      this.transform.y = translate.y;

      this.updateViewport();
    });

    viewer.addHandler('after-resize', () => {
      const { x, y } = viewer.viewport.getContainerSize();

      this.sizes.width = x;
      this.sizes.height = y;

      this.resize();
    });

    viewer.addHandler('tile-invalidated', async (e) => {
      const ctx: CanvasRenderingContext2D = await e.getData('context2d');
      const canvas = ctx.canvas;

      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < image.data.length; i += 4) {
        // Unknow block color
        if (image.data[i] === 205) {
          image.data[i + 3] = 0;
        }
      }

      ctx.putImageData(image, 0, 0);
      await e.setData(ctx, 'context2d');
    });

    return viewer;
  }

  private _setupWaypointsLayer() {
    const waypoints = new WaypointsLayer(this);
    const stage = waypoints.stage;
    const layer = waypoints.layer;

    stage.on('contextmenu', (e) => {
      e.evt.preventDefault();
    });

    // Zoom
    stage.on('wheel', (e) => {
      e.evt.preventDefault();

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const pixel = new OpenSeadragon.Point(pointer.x, pointer.y);
      const point = this.viewer.viewport.pointFromPixel(pixel, true);

      const scale = this.viewer.viewport.getZoom(true);

      const next = clamp(
        scale * Math.exp(-e.evt.deltaY * 0.001),
        this.viewer.viewport.getMinZoom(),
        this.viewer.viewport.getMaxZoom(),
      );

      this.viewer.viewport.zoomTo(next, point, true);
      // this.viewer.viewport.applyConstraints(true); Don't bound to the image
    });

    // Transform
    stage.on('pointerdown', (e) => {
      // Single pointer
      if (this._capturedId !== null) return;

      if (this.mode === 'route' && e.evt.button === 0) {
        waypoints.addWaypoint();
      }

      if (e.target.draggable() && e.evt.button !== 2) return;

      // Capture pointer event
      stage.setPointerCapture(e.pointerId);
      this._capturedId = e.pointerId;

      const leftClick = (e.evt.buttons & 1) === 1;

      if (this.mode === 'selection' && leftClick) {
        const position = layer.getRelativePointerPosition();
        if (!position) return;
        this.waypoints.selectionCoord = position;
        this.waypoints.selection.moveToTop();
      }

      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      this.startCoord.x = pointer.x;
      this.startCoord.y = pointer.y;
    });

    stage.on('pointerup pointercancel lostpointercapture', (e) => {
      if (e.pointerId !== this._capturedId) return;

      this._releaseCapturedPointer();
      this.waypoints.endSelection();
    });

    stage.on('pointermove', (e) => {
      if (!stage.hasPointerCapture(e.pointerId)) return;

      const leftClick = (e.evt.buttons & 1) === 1;
      const rightClick = (e.evt.buttons & 2) === 2;

      // Adjust initial heading
      if (this.mode === 'route' && leftClick && !rightClick) {
        this.waypoints.updateYaw();
        return;
      }

      // Selection
      if (this.mode === 'selection' && leftClick) {
        this.waypoints.updateSelection();
        return;
      }

      if (this.mode === 'pan' || rightClick) {
        const pointer = stage.getPointerPosition();
        if (!pointer) return;

        const dx = pointer.x - this.startCoord.x;
        const dy = pointer.y - this.startCoord.y;

        this.startCoord.x = pointer.x;
        this.startCoord.y = pointer.y;

        const dleta = this.viewer.viewport.deltaPointsFromPixels(new OpenSeadragon.Point(dx, dy), true);
        this.viewer.viewport.panBy(dleta.negate(), true);
      }
    });

    return waypoints;
  }

  private _setupGui() {
    const pane = new Pane({ title: 'Debug' }) as Pane & { fpsGraph: FPSGraph };
    pane.element.parentElement!.style.width = '320px';
    // Register plugin to the pane
    pane.registerPlugin(EssentialsPlugin);

    // Add a FPS graph
    const fpsGraph = pane.addBlade({
      view: 'fpsgraph',
      label: undefined,
      rows: 3,
    }) as FPSGraph;

    pane.fpsGraph = fpsGraph;

    return pane;
  }

  private _releaseCapturedPointer() {
    if (this._capturedId === null) return;

    const id = this._capturedId;
    const stage = this.waypoints.stage;

    this._capturedId = null;

    if (stage.hasPointerCapture(id)) {
      stage.releaseCapture(id);
    }
  }

  public setInteractionMode = (mode: InteractionMode) => {
    if (mode === this.mode) return;

    this._releaseCapturedPointer();

    if (this.mode === 'selection') {
      this.waypoints.cancelSelection();
    }

    const { container, layer } = this.waypoints;

    const listening = mode !== 'route';
    if (layer.listening() !== listening) {
      layer.listening(listening);
      layer.drawHit();
      layer.getNativeCanvasElement().style.cursor = '';
    }

    container.style.cursor = mode === 'route' ? 'crosshair' : 'default';
    this.mode = mode;
  };

  // Performance testing only
  public render = () => {
    this.pane.fpsGraph.begin();

    // Animation
    requestAnimationFrame(this.render);

    this.pane.fpsGraph.end();
  };

  public updateViewport() {
    this.background.updateTrasnform();
    this.obstacles.updateTransform();
    this.waypoints.updateTrasnform();
    this.robotMap.render();
  }

  public resize() {
    this.robotMap.resize();
    this.waypoints.resize();
  }

  public destory() {
    this.pane.dispose();
    this.viewer.destroy();

    this.robotMap.destory();
    this.obstacles.destory();
    this.waypoints.destory();
  }
}
