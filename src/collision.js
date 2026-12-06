/**
 * Reusable 2D collision detection and spatial math helpers.
 */

/**
 * Euclidean distance between two points.
 */
export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Checks overlap between two circles: { x, y, radius }.
 */
export function circleVsCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const combinedRadius = a.radius + b.radius;
  return dx * dx + dy * dy <= combinedRadius * combinedRadius;
}

/**
 * Checks overlap between a circle { x, y, radius } and a rect { x, y, width, height }.
 */
export function circleVsRect(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Checks overlap between two axis-aligned rectangles { x, y, width, height }.
 */
export function rectVsRect(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Checks whether a point lies inside a rectangle.
 */
export function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.width &&
    py >= rect.y &&
    py <= rect.y + rect.height
  );
}

/**
 * Clamps a circular entity inside rectangular arena bounds.
 */
export function clampCircleToBounds(circle, bounds) {
  circle.x = Math.max(
    bounds.x + circle.radius,
    Math.min(bounds.x + bounds.width - circle.radius, circle.x)
  );
  circle.y = Math.max(
    bounds.y + circle.radius,
    Math.min(bounds.y + bounds.height - circle.radius, circle.y)
  );
}

/**
 * Pushes a circle outside a solid rectangle if overlapping.
 * Returns true if a collision occurred.
 */
export function resolveCircleRectOverlap(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) {
    return false;
  }

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = circle.radius - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
  } else {
    // Center is inside the rectangle; push out along the shallowest axis.
    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.width - circle.x;
    const topPen = circle.y - rect.y;
    const bottomPen = rect.y + rect.height - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) circle.x = rect.x - circle.radius;
    else if (minPen === rightPen) circle.x = rect.x + rect.width + circle.radius;
    else if (minPen === topPen) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.height + circle.radius;
  }

  return true;
}
