// The words stand upright before the eye, at z = AT. How much of their sheet lies above the edge of the window: 0..1 of its height, below 0 when there is room left.
// From the eye at rest, without its shaking, so that the lines do not jump. fov: degrees; middle, tall: height of the sheet's centre, and of the sheet.
export const AT = -2.5;
export function hiddenTop(eye, look, fov, middle, tall) {
  const a = Math.atan2(look.y - eye.y, eye.z - look.z), up = middle - eye.y, far = eye.z - AT, depth = far * Math.cos(a) + up * Math.sin(a), at = up * Math.cos(a) - far * Math.sin(a);
  return (at + tall / 2 - depth * Math.tan((fov * Math.PI) / 360)) / tall;
}
