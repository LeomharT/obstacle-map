import type Experience from '.';

export default class BackgroundLayer {
  static DOTS_GAP = 50;

  constructor(exp: Experience) {
    this._exp = exp;

    this.elements = this._setupSVG();
  }

  private _exp: Experience;

  public elements: {
    svg: SVGSVGElement;
    pattern: SVGPatternElement;
    circle: SVGCircleElement;
  };

  private _setupSVG() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'background-layer';
    svg.style.pointerEvents = 'none';
    svg.style.position = 'absolute';
    svg.style.width = '100%';
    svg.style.height = '100%';

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '1');
    circle.setAttribute('cy', '1');
    circle.setAttribute('r', '1');
    circle.setAttribute('fill', '#91919a');

    const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
    pattern.id = 'background-pattern-dot';
    pattern.setAttribute('patternUnits', 'userSpaceOnUse');
    pattern.setAttribute('x', '0');
    pattern.setAttribute('y', '0');
    pattern.setAttribute('width', String(BackgroundLayer.DOTS_GAP));
    pattern.setAttribute('height', String(BackgroundLayer.DOTS_GAP));
    pattern.setAttribute('patternTransform', 'translate(0,0)');
    pattern.append(circle);
    svg.append(pattern);

    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', '0');
    rect.setAttribute('y', '0');
    rect.setAttribute('width', '100%');
    rect.setAttribute('height', '100%');
    rect.setAttribute('fill', 'url(#background-pattern-dot)');

    svg.append(rect);

    return { svg, pattern, circle };
  }

  public updateTrasnform = () => {
    const { pattern, circle } = this.elements;

    const scale = this._exp.transform.scale;

    const x = this._exp.transform.x;
    const y = this._exp.transform.y;

    pattern.setAttribute('patternTransform', `translate(${x},${y})`);
    pattern.setAttribute('width', String(BackgroundLayer.DOTS_GAP * scale));
    pattern.setAttribute('height', String(BackgroundLayer.DOTS_GAP * scale));

    circle.setAttribute('cx', String(1 * scale));
    circle.setAttribute('cy', String(1 * scale));
    circle.setAttribute('r', String(1 * scale));
  };
}
