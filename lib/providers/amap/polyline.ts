export function mergeStepPolylines(steps: { polyline: string }[]): string {
  const points: string[] = [];
  for (const step of steps) {
    if (!step.polyline) continue;
    for (const pt of step.polyline.split(";")) {
      if (!pt) continue;
      if (points.length === 0 || points[points.length - 1] !== pt) {
        points.push(pt);
      }
    }
  }
  return points.join(";");
}

export function parsePolyline(polyline?: string): [number, number][] {
  if (!polyline) return [];
  return polyline
    .split(";")
    .filter(Boolean)
    .map((pt) => {
      const [lng, lat] = pt.split(",").map(Number);
      return [lng, lat] as [number, number];
    })
    .filter(([lng, lat]) => !Number.isNaN(lng) && !Number.isNaN(lat));
}
