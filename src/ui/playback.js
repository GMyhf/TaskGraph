// 仅处理本次出队节点的后继，回退或换图时重建初始入度。
export function playback() {
  let previous, index, degree
  return (result, step) => {
    if (previous !== result || index > step) {
      previous = result
      index = 0
      degree = new Map(result.g.degree)
    }
    while (index < step) {
      for (const v of result.g.out.get(result.order[index++])) degree.set(v, degree.get(v) - 1)
    }
    return degree
  }
}
