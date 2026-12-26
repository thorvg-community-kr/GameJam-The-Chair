export type ThorvgRenderer = 'gl' | 'sw';

const SOFTWARE_GL =
    /swiftshader|llvmpipe|softpipe|software|basic render driver|microsoft basic/i;

export function isSoftwareGl(rendererName: string): boolean {
    return SOFTWARE_GL.test(rendererName);
}

export function chooseRenderer(
    hasWebGL2: boolean,
    requested: string | null,
): ThorvgRenderer {
    if (requested === 'sw') {
        return 'sw';
    }
    if (requested === 'gl') {
        return 'gl';
    }
    return hasWebGL2 ? 'gl' : 'sw';
}

// WebCanvas normally scales the whole surface, including intermediate effect
// buffers, by 1 + 0.75 * (DPR - 1). Limit the work in physical pixels.
export function rasterSize(
    width: number,
    height: number,
    dpr: number,
    maxWidth: number,
): { width: number; height: number } {
    const scale = Math.min(1 + 0.75 * (dpr - 1), maxWidth / width);
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

// Software paint is synchronous. Leave time for simulation and compositing,
// and wait for sustained headroom before allocating a larger surface.
const SOFTWARE_WIDTHS = [640, 800, 1000];
export class SoftwareRasterBudget {
    private level = 1;
    private slow = 0;
    private fast = 0;

    get width(): number {
        return SOFTWARE_WIDTHS[this.level];
    }

    record(ms: number): void {
        this.slow = ms > 14 ? this.slow + 1 : 0;
        this.fast = ms < 7 ? this.fast + 1 : 0;
        if (this.slow >= 4 && this.level > 0) {
            this.level--;
        } else if (this.fast >= 90 && this.level < SOFTWARE_WIDTHS.length - 1) {
            this.level++;
        } else {
            return;
        }
        this.slow = 0;
        this.fast = 0;
    }
}
