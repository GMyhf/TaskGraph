export function historyStack() {
  const past = [],
    future = []
  return {
    past,
    future,
    reset() {
      past.length = future.length = 0
    },
    push(previous) {
      future.length = 0
      past.push(previous)
      if (past.length > 20) past.shift()
    },
    move(current, undo) {
      const [source, target] = undo ? [past, future] : [future, past]
      if (source.length) {
        target.push(current)
        return source.pop()
      }
    },
  }
}
// 只保留版本一的业务字段，避免意外持久化导入文件中的无关信息。
export function normalize({ schemaVersion, projectName, startDate, deadline, dailyMinutes, tasks }) {
  return {
    schemaVersion,
    projectName,
    startDate,
    deadline,
    dailyMinutes,
    tasks: tasks.map(({ id, name, durationMinutes, dependencies }) => ({
      id,
      name,
      durationMinutes,
      dependencies,
    })),
  }
}
