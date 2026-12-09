'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')

describe('soft-nav-page-toc extension', () => {
  it('hooks pagesComposed', () => {
    const ext = require('../lib/extension.js')
    const handlers = {}
    ext.register.call({
      on (e, fn) { handlers[e] = fn },
      getLogger () { return { info () {} } },
    }, { config: {} })
    assert.equal(typeof handlers.pagesComposed, 'function')
  })

  it('injectAfterSiteJs inserts defer script after site.js', () => {
    const { injectAfterSiteJs } = require('../lib/extension.js')
    const html =
      '<body><script src="../../ui/js/site.js"></script></body>'
    const out = injectAfterSiteJs(html)
    assert.match(out, /site\.js"><\/script><script src="\.\.\/\.\.\/_\/js\/soft-nav-page-toc\.js" defer><\/script>/)
    assert.equal(injectAfterSiteJs(out), out)
  })

  it('injectAfterSiteJs keeps _/js when site.js is already in the supplemental bundle', () => {
    const { injectAfterSiteJs } = require('../lib/extension.js')
    const html =
      '<script id="site-script" src="../../_/js/site.js" data-ui-root-path="../../_"></script>'
    const out = injectAfterSiteJs(html)
    assert.match(out, /src="\.\.\/\.\.\/_\/js\/soft-nav-page-toc\.js" defer/)
    assert.doesNotMatch(out, /src="\.\.\/\.\.\/_\/" defer/)
  })

  it('toc script uses site.js sectionbody selector (no double combinator)', () => {
    const fs = require('node:fs')
    const path = require('node:path')
    const runtime = fs.readFileSync(path.join(__dirname, '../ui/js/page-toc-runtime.js'), 'utf8')
    assert.match(runtime, /\(c === 2 \? '\.sectionbody>' : ''\) \+ '\.sect' \+ c\)/)
    assert.match(runtime, /data-page-toc-root/)
    assert.doesNotMatch(runtime, /parts\.push\(c === 2 \? '\.sectionbody>' : ''\)/)
  })

  it('honors lowercased Antora playbook config injectscript: false', () => {
    const ext = require('../lib/extension.js')
    const handlers = {}
    ext.register.call({
      on (e, fn) { handlers[e] = fn },
      getLogger () { return { info () {} } },
    }, { config: { injectscript: false } })
    const page = {
      src: { component: 'home', module: 'ROOT', relative: 'index.adoc' },
      contents: Buffer.from('<script src="../../_/js/site.js"></script>'),
    }
    handlers.pagesComposed({
      playbook: { dir: process.cwd(), site: { keys: {} } },
      siteCatalog: { addFile () {} },
      contentCatalog: { findBy: () => [page] },
    })
    assert.doesNotMatch(page.contents.toString('utf8'), /soft-nav-page-toc\.js/)
  })

  it('runtime marks empty ToC aside as is-empty instead of removing it', () => {
    const fs = require('node:fs')
    const path = require('node:path')
    const runtime = fs.readFileSync(path.join(__dirname, '../ui/js/page-toc-runtime.js'), 'utf8')
    assert.match(runtime, /function markAsideEmpty/)
    assert.match(runtime, /aside\.classList\.add\('is-empty'\)/)
    assert.doesNotMatch(runtime, /removeChild\(aside\)/)
  })
})
