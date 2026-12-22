/* Shared canvas geometry: the usable area excludes the sidebar reserve.
   All centering, fit, zoom and pan logic must read from here. */

(function (BA) {
const FALLBACK_RESERVE = 384;

function readReserve(name, fallback) {
  try {
    const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    if (Number.isFinite(v)) return v;
  } catch (e) { /* ignore */ }
  return fallback;
}
const readReservedRight = () => readReserve("--panel-reserve", FALLBACK_RESERVE);

const viewport = {
  get reservedRight() {
    return readReservedRight();
  },
  get usableWidth() {
    return Math.max(240, window.innerWidth - this.reservedRight);
  },
  // The walk's box covers the bottom of the canvas while it is open (--bottom-reserve).
  get usableHeight() {
    return Math.max(160, window.innerHeight - readReserve("--bottom-reserve", 0));
  },
  // Screen-space center of the canvas area left of the sidebar.
  get virtualCenter() {
    return { x: this.usableWidth / 2, y: this.usableHeight / 2 };
  },
  // Screen-space rectangle available to the canvas (left of sidebar).
  get usableRect() {
    return {
      left: 0,
      top: 0,
      right: this.usableWidth,
      bottom: this.usableHeight,
      width: this.usableWidth,
      height: this.usableHeight
    };
  }
};

Object.assign(BA, { viewport });
})(window.BA = window.BA || {});
