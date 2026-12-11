export function cToF(c) {
  return c * 9 / 5 + 32;
}

export function fToC(f) {
  return (f - 32) * 5 / 9;
}

export function isPhysical(c) {
  return c > -273.15;
}
