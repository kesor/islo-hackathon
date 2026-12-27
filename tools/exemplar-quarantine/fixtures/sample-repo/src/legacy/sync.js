export function merge(a, b) {
  // legacy merge helper
  // TODO: remove after migration
  const out = Object.assign({}, a, b);
  try {
    return validate(out);
  } catch (e) {}
}
