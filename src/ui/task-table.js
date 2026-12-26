import { hours, esc, icon } from './draw.js'
import { $ } from './feedback.js'
import { clampPage } from '../state/view-state.js'
export function taskTable(p, r, details, valid, loopIds, start) {
  const size = Number($('size').value)
  let count = 0
  const query = $('query').value.trim().toLowerCase()
  $('details').setAttribute('aria-pressed', details)
  $('filter').querySelector('[value=loop]').disabled = !r.loop.length
  for (const k of ['hot', 'normal']) $('filter').querySelector('[value=' + k + ']').disabled = !valid()
  $('filter').querySelector('[value=blocked]').disabled = !r.blocked?.size
  if ($('filter').selectedOptions[0]?.disabled) $('filter').value = 'all'
  const labels = {
    blocked: '依赖阻塞',
    hot: '关键任务',
    normal: '普通任务',
    loop: '循环依赖',
    pending: '暂未计算',
  }
  const rows = []
  for (const t of p.tasks) {
    const x = r.times?.get(t.id)
    const type = x
      ? x.slack
        ? 'normal'
        : 'hot'
      : loopIds.has(t.id)
        ? 'loop'
        : r.blocked?.has(t.id)
          ? 'blocked'
          : 'pending'
    if ($('filter').value !== 'all' && $('filter').value !== type) continue
    if (![t.id, t.name].some((v) => v.toLowerCase().includes(query))) continue
    count++
    if (count <= start || count > start + size) continue
    rows.push(`<tr><td><button data-id="${t.id}"><b class="${type}">${t.id}</b>${esc(t.name)}</button></td>
      <td>${hours(t.durationMinutes)}</td><td>${t.dependencies.join('、') || '—'}</td>
      ${details ? ['es', 'ef', 'ls', 'lf'].map((k) => '<td>' + hours(x[k]) + '</td>').join('') : ''}
      <td>${x ? hours(x.slack) : '—'}</td><td><span class="badge ${type}">${labels[type]}${r.membership?.get(t.id) || ''}</span></td>
      <td><button data-id="${t.id}" aria-label="编辑 ${t.id}">${icon('edit')}编辑</button></td></tr>`)
  }
  const offset = clampPage(start, count, size)
  if (offset !== start) return taskTable(p, r, details, valid, loopIds, offset)
  $('pager').hidden = count <= 25
  $('backPage').disabled = !start
  $('nextPage').disabled = start + size >= count
  $('pageNo').textContent = 1 + start / size + ' / ' + Math.ceil(count / size)
  $('count').textContent = count === p.tasks.length ? count : count + ' / ' + p.tasks.length
  $('tasks').innerHTML = `<thead><tr><th>任务名称</th><th>预计耗时</th><th>前置任务</th>
    ${details ? '<th>最早开始</th><th>最早结束</th><th>最迟开始</th><th>最迟结束</th>' : ''}
    <th>时间余量</th><th>任务类型</th><th>操作</th></tr></thead><tbody>${rows.join('')}</tbody>`
  $('listEmpty').hidden = count > 0
  $('listEmpty').innerHTML = p.tasks.length
    ? '未找到匹配的任务 <button id="clear">清除筛选</button>'
    : '暂无任务'
  return start
}
