export function clampPage(offset, count, size) {
  return Math.max(0, Math.min(offset, Math.floor((count - 1) / size) * size))
}
export function delaySearch(fn) {
  let timer
  return () => {
    clearTimeout(timer)
    timer = setTimeout(fn, 150)
  }
}
