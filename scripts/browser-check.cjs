// 可选交互回归。需要 Playwright 以及本机 Chrome、Edge，项目运行不依赖这些工具。
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
let url
const server = spawn(
  process.env.PYTHON || 'python',
  ['-u', '-B', '-m', 'http.server', '0', '--bind', '127.0.0.1'],
  { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
)
const stamp =
  process.env.TASKGRAPH_STAMP ||
  new Date(Date.now() + 28800000).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_')
async function run(channel) {
  const browser = await chromium.launch({ channel })
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1040 } })
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const click = (s) => page.click(s),
      read = (s) => page.innerText(s)
    const shot = async (label) => {
      if (process.env.TASKGRAPH_SHOTS && channel === 'chrome') {
        await page.screenshot({
          path: path.join(process.env.TASKGRAPH_SHOTS, 'chrome_' + label + '_' + stamp + '.png'),
        })
      }
    }
    page.on('pageerror', console.error)
    await page.goto(url)
    await page.waitForSelector('.node')
    assert.equal(await page.locator('.node.hot').count(), 5)
    assert.match(await read('#metrics'), /2026-12-28/)
    await shot('graph')
    await page.fill('#query', '核心算法')
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
    await click('[aria-label="编辑 B"]')
    await click('#submit')
    assert.equal(await page.inputValue('#query'), '核心算法')
    assert.equal(await page.locator('tbody tr').count(), 1)
    await page.fill('#query', 'missing')
    await click('#clear')
    await page.selectOption('#filter', 'normal')
    assert.equal(await page.locator('tbody tr').count(), 1)
    await page.selectOption('#filter', 'all')
    await click('#details')
    assert.match(await read('#tasks'), /最早开始/)
    await click('#details')
    await click('[data-view=days]')
    await shot('days')
    assert.equal(await page.locator('.day').count(), 8)
    await click('[data-view=demo]')
    await click('#step')
    await shot('demo')
    assert.match(await read('#foot'), /B → C/)
    await click('#play')
    await click('#play')
    await click('#reset')
    await click('[data-view=graph]')
    await click('#add')
    await page.fill('[name=name]', '验收')
    await click('input[value=F]')
    await click('#submit')
    assert.equal(await read('#count'), '7')
    await click('[aria-label="编辑 G"]')
    await page.fill('[name=minutes]', '180')
    await click('#submit')
    assert.match(await read('#metrics'), /9\s*天/)
    await click('#settings')
    await page.fill('[name=end]', '2026-01-01')
    await click('#submit')
    assert.match(await read('#error'), /不能早于/)
    await click('#cancel')
    await page.reload()
    await page.waitForSelector('.node')
    assert.equal(await read('#count'), '7')
    let exported
    for (const format of ['csv', 'json']) {
      await click('#export')
      const pending = page.waitForEvent('download')
      await click('#' + format)
      const data = fs.readFileSync(await (await pending).path(), 'utf8')
      if (format === 'json') exported = data
      assert.ok(data.includes('验收'))
    }
    const load = async (file) => {
      await page.setInputFiles(
        '#file',
        typeof file === 'string' ? path.join(root, 'examples', file + '.json') : file,
      )
      await click('#yes')
      await page.waitForSelector('#question', { state: 'hidden' })
    }
    await page.setInputFiles('#file', path.join(root, 'examples/invalid-input.json'))
    await page.waitForSelector('#notice.warning')
    assert.equal(await read('#count'), '7')
    const upload = (data) =>
      load({
        name: 'project.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
    await upload(JSON.parse(exported))
    assert.equal(await read('#count'), '7')
    await load('single')
    await click('[data-view=days]')
    await click('.parts button')
    await click('#remove')
    await click('#yes')
    await page.waitForSelector('#first')
    assert.doesNotMatch(await read('main'), /1–0/)
    await click('#first')
    await page.fill('[name=name]', '新任务')
    await click('#submit')
    await page.waitForSelector('.node')
    for (const n of [100, 101]) {
      const project = JSON.parse(fs.readFileSync(path.join(root, 'examples/course-project.json')))
      project.tasks = Array.from({ length: n }, (_, i) => ({
        id: 'N' + i,
        name: '任务' + i,
        durationMinutes: 1,
        dependencies: i < 3 ? ['N' + ((i + 1) % 3)] : [],
      }))
      await load({
        name: 'ring.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(project)),
      })
      await page.waitForSelector('#locate')
      assert.equal(await page.locator('.node.bad').count(), n === 100 ? 3 : 0)
      await click('#locate')
      assert.equal(await page.locator('tbody tr').count(), 3)
      await click('[aria-label="编辑 N0"]')
      await click('input[value=N1]')
      await click('#submit')
      await page.waitForSelector('#metrics:not(.alert)')
      assert.equal(await read('#count'), String(n))
    }
    const sample = JSON.parse(fs.readFileSync(path.join(root, 'examples/course-project.json')))
    sample.tasks[0].dependencies = ['A']
    await upload(sample)
    await click('[aria-label="编辑 A"]')
    await page.fill('[name=name]', '自依赖测试')
    await click('#submit')
    await page.waitForFunction(() => document.querySelector('#saved').textContent === '草稿已保存')
    await page.reload()
    await page.waitForSelector('#locate')
    assert.match(await read('#tasks'), /自依赖测试/)
    await click('[aria-label="编辑 A"]')
    await click('[name=unlink]')
    await click('#submit')
    await click('#undo')
    await page.waitForSelector('#locate')
    await click('#redo')
    await click('#plus')
    await click('[aria-label="编辑 A"]')
    await click('#submit')
    assert.match(await read('.tools'), /115%/)
    await click('#base')
    await click('[data-view=demo]')
    await click('#play')
    await click('[aria-label="编辑 B"]')
    await page.fill('[name=minutes]', '360')
    await click('#submit')
    assert.match(await read('#foot'), /0 \/ 6/)
    await click('#compare')
    assert.match(await read('#reason'), /12 小时 → 14 小时/)
    await click('#yes')
    await click('#settings')
    await page.fill('[name=daily]', '30')
    await click('#submit')
    await click('[data-view=days]')
    await click('#next')
    await click('.parts button')
    await click('#submit')
    assert.match(await read('.days'), /第 31/)
    await page.waitForFunction(() => document.querySelector('#saved').textContent === '已保存到本机')
    const peer = await page.context().newPage()
    await peer.goto(url)
    await peer.click('#settings')
    await peer.fill('[name=name]', '窗口二')
    await peer.click('#submit')
    await page.waitForSelector('#conflict')
    await click('#settings')
    await page.fill('[name=name]', '窗口一')
    await click('#submit')
    await page.waitForFunction(() =>
      document.querySelector('#conflict').textContent.includes('保存失败'),
    )
    await peer.reload()
    await peer.waitForSelector('.node')
    assert.match(await peer.innerText('#project'), /窗口二/)
    await peer.close()
    await page.reload()
    await page.waitForSelector('.node')
    for (const n of [1000, 2000]) {
      const { generate } = await import('./data.js')
      await upload(generate(n, 20261217, '稀疏'))
      await page.waitForFunction((n) => document.querySelector('#count').textContent === String(n), n)
      assert.equal(await page.locator('tbody tr').count(), 50)
      await click('#nextPage')
      await click('tbody button')
      assert.equal(await page.locator('.deps input').count(), 50)
      await click('#cancel')
    }
    await click('#project')
    await click('[data-sample="course-project"]')
    await click('#yes')
    await page.waitForSelector('.node')
    await click('#dismiss')
    for (const width of [1280, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 844 })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())))
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        '页面横溢 ' + width,
      )
      if (width === 390) await shot('mobile')
    }
    await click('#wipe')
    await click('#yes')
    await page.waitForFunction(
      () => document.querySelector('#auto').getAttribute('aria-pressed') === 'false',
    )
    await page.reload()
    await page.waitForSelector('.node')
    assert.match(await read('#saved'), /仅本页/)
    await click('#auto')
    await page.waitForFunction(() => document.querySelector('#saved').textContent === '已保存到本机')
    await page.fill('#query', '核心算法')
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
    await click('[aria-label="编辑 B"]')
    await click('#remove')
    await click('#yes')
    await page.waitForSelector('#clear')
    await page.focus('#add')
    await page.keyboard.press('Control+z')

    await page.waitForSelector('[aria-label="编辑 B"]')
    const temp = await browser.newPage()
    await temp.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error('禁止访问')
        },
      }),
    )
    await temp.goto(url)
    await temp.waitForSelector('#conflict')
    await temp.click('#settings')
    await temp.fill('[name=name]', '临时')
    await temp.click('#submit')
    assert.match(await temp.innerText('#project'), /临时/)
    await Promise.all([temp.waitForEvent('download'), temp.click('#copy')])
    await temp.close()
    assert.deepEqual(errors, [])
    console.log(browser.version())
    if (process.env.TASKGRAPH_BENCH) {
      await page.goto(url + '/scripts/render.html')
      await page.waitForFunction(() => document.querySelector('#result').dataset.done, null, {
        timeout: 240000,
      })
      const raw = JSON.parse(await read('#result'))
      fs.writeFileSync(
        path.join(root, 'docs/experiments', channel + '_' + stamp + '.json'),
        JSON.stringify({ ...raw, version: browser.version(), cpu: require('node:os').cpus()[0].model }),
      )
    }
    console.log(channel, '交互验收通过')
  } finally {
    await browser.close()
  }
}
;(async () => {
  try {
    const [line] = await require('node:events').once(server.stdout, 'data', {
      signal: AbortSignal.timeout(8000),
    })
    const port = String(line).match(/port (\d+)/)?.[1]
    if (!port) throw Error('本地服务启动失败 ' + line)
    url = 'http://127.0.0.1:' + port
    if (!(await fetch(url)).ok) throw Error('服务未就绪')
    for (const channel of process.argv.length > 2 ? process.argv.slice(2) : ['chrome', 'msedge'])
      await run(channel)
  } finally {
    server.kill()
  }
})()
