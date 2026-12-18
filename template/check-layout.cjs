// Optional visual checks. Run with Node, playwright-core and its local Chromium.
const { chromium } = require('playwright-core')
const { readFileSync } = require('node:fs')
const assert = require('node:assert/strict')
const widths = [320,360,375,390,430,540,730,731,768,873,940,941,960,1024,1220,1440]

function inspect() {
  const rect = el => el.getBoundingClientRect()
  const all = sel => [...document.querySelectorAll(sel)]
  const errors = []
  const check = (pass, message) => { if (!pass) errors.push(message) }
  const aligned = (nodes, edge, label) => {
    const values = nodes.map(el => rect(el)[edge])
    check(Math.max(...values) - Math.min(...values) < 1, label + ': ' + values)
  }
  check(all('main section').length === 8 && all('.nav a').length === 8, 'expected eight sections')
  check(document.documentElement.scrollWidth <= innerWidth, 'horizontal overflow')
  for (const node of all('header, .hero, .bulletin, .quick a, article, .links, .qbox, footer')) {
    check(node.scrollWidth <= node.clientWidth + 1, 'content overflow in ' + (node.id || node.className))
  }
  for (const node of all('a[href^="#"]')) {
    check(document.getElementById(node.hash.slice(1)), 'broken link ' + node.hash)
  }
  for (const group of all('.grid')) {
    const count = getComputedStyle(group).gridTemplateColumns.split(' ').length
    const cards = [...group.children]
    for (let row = 0; row < cards.length; row += count) {
      const cells = cards.slice(row, row + count)
      const label = group.closest('section').id + '/' + row
      aligned(cells, 'top', label)
      aligned(cells, 'bottom', label)
      for (const sel of ['h3','p','.value','.source']) {
        aligned(cells.map(card => card.querySelector(sel)), 'top', label + '/' + sel)
      }
      if (row + count < cards.length) {
        check(rect(cards[row+count]).top > rect(cells[0]).bottom, 'overlapping rows ' + label)
      }
    }
  }
  for (const sel of ['.quick .desc','.quick .ahead','.tools article>div:last-child','.prose']) {
    aligned(all(sel), 'left', sel)
  }
  const picture = rect(document.querySelector('.art'))
  const intro = rect(document.querySelector('.hero p'))
  check(picture.left >= intro.right - 1 || picture.bottom <= intro.top + 1, 'cover overlaps intro')
  const back = rect(document.querySelector('#toplink'))
  const nav = rect(document.querySelector('nav'))
  check(back.top >= nav.top && back.bottom <= nav.bottom, 'back button outside navigation')
  const items = all('.reel a')
  if (items.length) {
    check(all('.reel a.current').length === 1, 'missing model update')
    check(document.querySelector('.transport').hidden === (items.length < 2), 'wrong ticker controls')
  }
  return errors
}

async function checkFile(browser, path) {
  const html = readFileSync(path, 'utf8')
  const page = await browser.newPage({reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', r => r.request().url() === 'https://report.test/' ?
    r.fulfill({contentType:'text/html',body:html}) : r.abort())
  await page.goto('https://report.test/')
  await page.locator('details').evaluateAll(items => items.forEach(el => {el.open = true}))
  for (const theme of ['dark','light']) {
    await page.locator('[data-mode="'+theme+'"]').click()
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    for (const width of widths) {
      await page.setViewportSize({width,height:850})
      for (const failure of await page.evaluate(inspect)) errors.push(theme + ' ' + width + ': ' + failure)
    }
  }
  await page.close()
  assert.deepEqual(errors, [], path + ' ' + errors.slice(0, 5).join('\n'))
  console.log(path + ': OK, ' + widths.length + ' widths × 2 themes')
}

async function main() {
  if (!process.argv[2]) throw new Error('Usage: node template/check-layout.cjs report.html [more.html ...]')
  const browser = await chromium.launch()
  try {
    for (const file of process.argv.slice(2)) await checkFile(browser, file)
  } finally {
    await browser.close()
  }
}

main().catch(e => {console.error(e);process.exitCode=1})
