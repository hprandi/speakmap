export type Viewport = { readonly x: number; readonly y: number; readonly zoom: number };
export type MapRect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
export type AreaSize = { readonly width: number; readonly height: number };
export type CameraMove = { readonly viewport: Viewport; readonly animated: boolean };

export class ComfortZoneCamera {
  private readonly zoneFraction: number;

  constructor(zoneFraction = 0.7) {
    this.zoneFraction = zoneFraction;
  }

  decideMove(root: MapRect, focus: MapRect, area: AreaSize, currentViewport: Viewport | undefined): CameraMove | undefined {
    const isFirstRender = currentViewport === undefined;
    const start = currentViewport ?? this.centeredOn(root, area, 1);
    const target = this.contains(start, area, focus) ? start : this.centeredOn(focus, area, start.zoom);
    if (!isFirstRender && target === start) return undefined;
    return { viewport: target, animated: !isFirstRender };
  }

  private centeredOn(rect: MapRect, area: AreaSize, zoom: number): Viewport {
    const centerX = (rect.x + rect.width / 2) * zoom;
    const centerY = (rect.y + rect.height / 2) * zoom;
    return { x: area.width / 2 - centerX, y: area.height / 2 - centerY, zoom };
  }

  private contains(viewport: Viewport, area: AreaSize, rect: MapRect): boolean {
    const marginX = (area.width * (1 - this.zoneFraction)) / 2;
    const marginY = (area.height * (1 - this.zoneFraction)) / 2;
    const left = rect.x * viewport.zoom + viewport.x;
    const top = rect.y * viewport.zoom + viewport.y;
    const right = left + rect.width * viewport.zoom;
    const bottom = top + rect.height * viewport.zoom;
    return left >= marginX && top >= marginY && right <= area.width - marginX && bottom <= area.height - marginY;
  }
}
