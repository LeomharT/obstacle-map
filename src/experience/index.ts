import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import OpenSeadragon from 'openseadragon';
import { BladeApi, Pane } from 'tweakpane';
import BackgroundLayer from './BackgroundLayer';
import ObstaclesLayer from './ObstaclesLayer';
import RobotMapLayer from './RobotMapLayer';
import type { MapMeta } from './types';

type FPSGraph = BladeApi & {
  begin: () => void;
  end: () => void;
};

const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(value, max));
};

export default class Experience {
  constructor(url: string, element: HTMLDivElement) {
    this._url = url;

    this.element = element;

    this.pane = this._setupGui();

    this.viewer = this._setupViewer();
    this.robotMap = new RobotMapLayer(this);
    this.obstacles = new ObstaclesLayer(this);
    this.background = new BackgroundLayer(this);

    this.element.append(this.obstacles.canvas);
    this.element.append(this.robotMap.canvas);
  }

  private _url: string;

  public element: HTMLElement;

  public viewer: OpenSeadragon.Viewer;

  public robotMap: RobotMapLayer;

  public obstacles: ObstaclesLayer;

  public background: BackgroundLayer;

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
    width     : 7865,
    height    : 6498,
    origin    : [-260.50182054114464, -321.37260119889703, 0],
    resolution: 0.0500000007,
  };

  public pane: Pane & {
    fpsGraph: FPSGraph;
  };

  private _setupViewer() {
    // prettier-ignore
    const viewer = OpenSeadragon({
      tileSources              : this._url,
      element                  : this.element,
      drawer                   : ['webgl', 'canvas'],
      mouseNavEnabled          : true,
      gestureSettingsMouse     : {
        clickToZoom   : false,
        dblClickToZoom: false,
        dragToPan     : false,
        scrollToZoom  : false,
      },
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

    viewer.addHandler('resize', () => {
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

    viewer.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();

        const pixel = new OpenSeadragon.Point(e.offsetX, e.offsetY);
        const point = viewer.viewport.pointFromPixel(pixel, true);

        const scale = viewer.viewport.getZoom(true);

        const next = clamp(
          scale * Math.exp(-e.deltaY * 0.001),
          viewer.viewport.getMinZoom(),
          viewer.viewport.getMaxZoom(),
        );

        viewer.viewport.zoomTo(next, point, true);
        // viewer.viewport.applyConstraints(true); Don't bound to the image
      },
      { passive: false },
    );

    viewer.canvas.addEventListener('pointerdown', (e) => {
      viewer.canvas.setPointerCapture(e.pointerId);

      this.startCoord.x = e.offsetX;
      this.startCoord.y = e.offsetY;
    });

    viewer.canvas.addEventListener('pointerup', (e) => {
      if (viewer.canvas.hasPointerCapture(e.pointerId)) {
        viewer.canvas.releasePointerCapture(e.pointerId);
      }
    });

    viewer.canvas.addEventListener('pointermove', (e) => {
      if (!viewer.canvas.hasPointerCapture(e.pointerId)) return;

      const dx = e.offsetX - this.startCoord.x;
      const dy = e.offsetY - this.startCoord.y;

      const dleta = viewer.viewport.deltaPointsFromPixels(new OpenSeadragon.Point(dx, dy), true);
      viewer.viewport.panBy(dleta.negate(), true);

      this.startCoord.x = e.offsetX;
      this.startCoord.y = e.offsetY;
    });

    viewer.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    return viewer;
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

  public render = () => {
    this.pane.fpsGraph.begin();

    // Animation
    requestAnimationFrame(this.render);

    this.pane.fpsGraph.end();
  };

  public updateViewport() {
    this.background.updateTrasnform();
    this.obstacles.updateTransform();
    this.robotMap.render();
  }

  public resize() {
    this.robotMap.resize();
  }

  public destory() {
    this.pane.dispose();
    this.viewer.destroy();

    this.robotMap.destory();
    this.obstacles.destory();
  }
}
