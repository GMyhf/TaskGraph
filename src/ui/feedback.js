import { esc, icon } from './draw.js'
export const $ = (id) => document.getElementById(id)
const question = $('question')
export function notify(text, failed = false) {
  $('notice').hidden = !text
  $('notice').className = failed ? 'warning' : ''
  $('notice').innerHTML =
    `<span>${esc(text)}</span><button class="square" id="dismiss" aria-label="关闭提示">${icon('close')}</button>`
}
export function ask(title, body, action) {
  $('questionTitle').textContent = title
  $('reason').textContent = body
  $('yes').textContent = action || '知道了'
  $('yes').className = action === '确认删除' ? 'blue destroy' : 'blue'
  question.querySelector('[value=cancel]').hidden = !action
  question.returnValue = 'cancel'
  question.showModal()
  return new Promise((resolve) =>
    question.addEventListener('close', () => resolve(question.returnValue === 'ok'), { once: true }),
  )
}
