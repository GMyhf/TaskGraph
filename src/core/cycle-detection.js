// 栈内的灰色节点对应当前 DFS 路径，回边两端界定一个真环。
export function cycle({ nodes, out }) {
  const seen = new Set(),
    stack = [],
    active = new Map()
  function visit(u) {
    if (active.has(u)) return [...stack.slice(active.get(u)), u]
    if (seen.has(u)) return
    seen.add(u)
    active.set(u, stack.length)
    stack.push(u)
    for (const v of out.get(u)) {
      const hit = visit(v)
      if (hit) return hit
    }
    active.delete(u)
    stack.pop()
  }
  for (const u of nodes.keys()) {
    const hit = visit(u)
    if (hit) return hit
  }
  return []
}

// Tarjan 分组。Kahn 没有出队且不属于循环的节点是被阻塞的后继。
export function diagnose(graph, order) {
  const index = new Map(),
    low = new Map(),
    active = new Set(),
    stack = [],
    groups = [],
    membership = new Map()
  function visit(id) {
    index.set(id, index.size)
    low.set(id, index.get(id))
    stack.push(id)
    active.add(id)
    for (const v of graph.out.get(id)) {
      if (!index.has(v)) {
        visit(v)
        low.set(id, Math.min(low.get(id), low.get(v)))
      } else if (active.has(v)) low.set(id, Math.min(low.get(id), index.get(v)))
    }
    if (low.get(id) !== index.get(id)) return
    const group = []
    do {
      const v = stack.pop()
      group.push(v)
      active.delete(v)
    } while (group.at(-1) !== id)
    if (group.length > 1 || graph.out.get(id).includes(id)) {
      groups.push(group)
      for (const v of group) membership.set(v, groups.length)
    }
  }
  const blocked = new Set(graph.nodes.keys())
  for (const id of order) blocked.delete(id)
  for (const id of blocked) if (!index.has(id)) visit(id)
  for (const id of membership.keys()) blocked.delete(id)
  return { groups, membership, blocked }
}
