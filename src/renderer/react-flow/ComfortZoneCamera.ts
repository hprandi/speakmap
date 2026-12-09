export type Viewport = { readonly x: number; readonly y: number; readonly zoom: number };
export type MapRect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
export type AreaSize = { readonly width: number; readonly height: number };

export class ComfortZoneCamera {
  private readonly zoneFraction: number;

  constructor(zoneFraction = 0.7) {
    this.zoneFraction = zoneFraction;
  }

  centerOn(rect: MapRect, area: AreaSize, zoom: number): Viewport {
    const centerX = (rect.x + rect.width / 2) * zoom;
    const centerY = (rect.y + rect.height / 2) * zoom;
    return { x: area.width / 2 - centerX, y: area.height / 2 - centerY, zoom };
  }

  follow(viewport: Viewport, area: AreaSize, focused: MapRect): Viewport | undefined {
    return this.isInsideZone(viewport, area, focused) ? undefined : this.centerOn(focused, area, viewport.zoom);
  }

  private isInsideZone(viewport: Viewport, area: AreaSize, focused: MapRect): boolean {
    const marginX = (area.width * (1 - this.zoneFraction)) / 2;
    const marginY = (area.height * (1 - this.zoneFraction)) / 2;
    const left = focused.x * viewport.zoom + viewport.x;
    const top = focused.y * viewport.zoom + viewport.y;
    const right = left + focused.width * viewport.zoom;
    const bottom = top + focused.height * viewport.zoom;
    return left >= marginX && top >= marginY && right <= area.width - marginX && bottom <= area.height - marginY;
  }
}
