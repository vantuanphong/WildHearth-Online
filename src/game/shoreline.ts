/** Organic meandering coastline separating Western Ocean from Sunset Beach sand. */
export function getShorelineX(y: number): number {
  return (
    -195 +
    Math.sin(y * 0.008 + 0.9) * 32 +
    Math.cos(y * 0.019 + 0.3) * 16 +
    Math.sin(y * 0.041) * 7
  );
}
