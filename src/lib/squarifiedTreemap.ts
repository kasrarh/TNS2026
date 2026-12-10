export interface TreemapInput<T> {
  item: T;
  weight: number;
}

export interface TreemapRect<T> {
  item: T;
  weight: number;
  /** Percentage coordinates (0..100) within the container */
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function worstAspectRatio(rowAreas: number[], shortSide: number): number {
  if (rowAreas.length === 0 || shortSide <= 0) return Infinity;
  let sum = 0;
  let min = Infinity;
  let max = 0;
  for (const area of rowAreas) {
    sum += area;
    if (area < min) min = area;
    if (area > max) max = area;
  }
  if (min <= 0 || sum <= 0) return Infinity;
  const s2 = shortSide * shortSide;
  const sum2 = sum * sum;
  return Math.max((s2 * max) / sum2, sum2 / (s2 * min));
}

/**
 * Computes a squarified treemap (Bruls, Huizing, van Wijk) that packs every
 * weighted item into a single 100% x 100% rectangle with zero gaps while
 * keeping aspect ratios as close to squares/balanced rectangles as possible.
 *
 * `containerAspect` (width / height) is used so the aspect-ratio optimization
 * accounts for the real rendered shape of the full-width container.
 */
export function computeSquarifiedTreemap<T>(
  inputs: TreemapInput<T>[],
  containerAspect = 1.65,
): TreemapRect<T>[] {
  if (inputs.length === 0) return [];

  const totalWeight = inputs.reduce((acc, entry) => acc + Math.max(entry.weight, 0.1), 0);
  const canvasW = containerAspect * 100;
  const canvasH = 100;
  const totalArea = canvasW * canvasH;

  // Sort descending by weight so higher tiers anchor the prominent top-left regions
  const items = [...inputs]
    .map((entry) => ({
      item: entry.item,
      weight: Math.max(entry.weight, 0.1),
      area: (Math.max(entry.weight, 0.1) / totalWeight) * totalArea,
    }))
    .sort((a, b) => b.weight - a.weight);

  const results: TreemapRect<T>[] = [];
  const box: Box = { x: 0, y: 0, w: canvasW, h: canvasH };

  let row: typeof items = [];

  const layoutRow = (currentRow: typeof items) => {
    if (currentRow.length === 0) return;
    const rowArea = currentRow.reduce((sum, entry) => sum + entry.area, 0);

    if (box.w >= box.h) {
      // Lay out as a vertical column along the left edge of the remaining box
      const colW = box.h > 0 ? rowArea / box.h : 0;
      let cursorY = box.y;
      for (const entry of currentRow) {
        const rectH = colW > 0 ? entry.area / colW : 0;
        results.push({
          item: entry.item,
          weight: entry.weight,
          x: (box.x / canvasW) * 100,
          y: (cursorY / canvasH) * 100,
          width: (colW / canvasW) * 100,
          height: (rectH / canvasH) * 100,
        });
        cursorY += rectH;
      }
      box.x += colW;
      box.w = Math.max(0, box.w - colW);
    } else {
      // Lay out as a horizontal strip along the top edge of the remaining box
      const rowH = box.w > 0 ? rowArea / box.w : 0;
      let cursorX = box.x;
      for (const entry of currentRow) {
        const rectW = rowH > 0 ? entry.area / rowH : 0;
        results.push({
          item: entry.item,
          weight: entry.weight,
          x: (cursorX / canvasW) * 100,
          y: (box.y / canvasH) * 100,
          width: (rectW / canvasW) * 100,
          height: (rowH / canvasH) * 100,
        });
        cursorX += rectW;
      }
      box.y += rowH;
      box.h = Math.max(0, box.h - rowH);
    }
  };

  for (const next of items) {
    const shortSide = Math.min(box.w, box.h);
    if (row.length === 0) {
      row.push(next);
      continue;
    }

    const currentAreas = row.map((r) => r.area);
    const nextAreas = [...currentAreas, next.area];

    if (worstAspectRatio(nextAreas, shortSide) <= worstAspectRatio(currentAreas, shortSide)) {
      row.push(next);
    } else {
      layoutRow(row);
      row = [next];
    }
  }

  layoutRow(row);

  return results;
}
