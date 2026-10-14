
export function getComplementaryColor(hex: string): string {
    // Normalize HEX input (#RGB or #RRGGBB)
    hex = hex.replace(/^#/, "");

    if (/^[0-9a-fA-F]{3}$/.test(hex)) {
        hex = hex
            .split("")
            .map((char) => char + char)
            .join("");
    }

    if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
        throw new Error("Invalid HEX color. Use #RGB or #RRGGBB.");
    }

    const num = parseInt(hex, 16);

    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    const l = (max + min) / 2;
    let s = 0;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));

        if (max === r) {
            h = 60 * (((g - b) / delta) % 6);
        } else if (max === g) {
            h = 60 * ((b - r) / delta + 2);
        } else {
            h = 60 * ((r - g) / delta + 4);
        }
    }

    // Rotate hue by 180 degrees
    h = (h + 180) % 360;

    // Convert HSL back to RGB
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let rp = 0;
    let gp = 0;
    let bp = 0;

    if (h < 60) [rp, gp, bp] = [c, x, 0];
    else if (h < 120) [rp, gp, bp] = [x, c, 0];
    else if (h < 180) [rp, gp, bp] = [0, c, x];
    else if (h < 240) [rp, gp, bp] = [0, x, c];
    else if (h < 300) [rp, gp, bp] = [x, 0, c];
    else[rp, gp, bp] = [c, 0, x];

    const toHex = (value: number): string =>
        Math.round((value + m) * 255)
            .toString(16)
            .padStart(2, "0");

    return `#${toHex(rp)}${toHex(gp)}${toHex(bp)}`.toUpperCase();
}
