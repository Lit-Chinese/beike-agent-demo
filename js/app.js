/* 靓中文 · 备课智能体 演示版：回放一次真实备课。不接模型，所有内容都在 data.js 和 assets/ 里。 */
(function () {
  'use strict'
  const D = window.DEMO
  const $ = (s, r) => (r || document).querySelector(s)
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s))

  /** 建一个元素：h('div', {class:'x', onclick: fn}, 子元素或文字…) */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue
      if (k === 'class') el.className = v
      else if (k === 'html') el.innerHTML = v
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
      else el.setAttribute(k, v === true ? '' : v)
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)))
    }
    return el
  }
  /** 换掉一个元素里的全部内容（数组摊平，空的跳过） */
  function fill(el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false)) }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

  /* ---------------- 首页 ---------------- */
  const TOOLS = [
    { id: 'words', ico: '词', name: '本课词表', sub: '找生词、定拼音' },
    { id: 'level', ico: '级', name: '查等级', sub: '词、语法点几级' },
    { id: 'pinyin', ico: '拼', name: '加拼音', sub: '按等级标准注音' },
    { id: 'exercise', ico: '练', name: '做练习', sub: '挖空·排序·配对' },
    { id: 'cards', ico: '卡', name: '做词卡', sub: '讲解·认读·回忆' },
    { id: 'copybook', ico: '字', name: '做字帖', sub: '米字格·描红·笔顺' },
    { id: 'uno', ico: '牌', name: '中文 UNO', sub: '同色或同词出牌' },
    { id: 'radical', ico: '部', name: '部首卡', sub: '部首标颜色·拆开' },
  ]
  const HINTS = {
    simple: '随口一问、做个小东西。演示版里八个小工具都能点开；自由问答没有收录。',
    plan: '和智能体一起写教案。它边想边写，每一步怎么想的会按时间出现在对话里。',
    ppt: '按教案做一套能上课用的课件，生词、语法、练习都排好。',
    game: '把这节课做成能玩的：VR 场景课件、课堂小游戏。',
  }
  const CHIPS = {
    simple: [
      { text: '给这课的生词做一套词卡', tool: 'cards', plain: true },
      { text: '出一份挖空练习', tool: 'exercise', plain: true },
      { text: '“痛快”是几级词？', tool: 'level', plain: true },
    ],
    plan: [{ text: '根据这个给我做个 45 分钟的教案。', go: 'plan', pdf: '第29课 晚会开得非常成功.pdf' }],
    ppt: [{ text: '根据教案制作 PPT', go: 'ppt' }],
    game: [{ text: '根据教案制作 VR 感 3D 游戏', go: 'vr' }, { text: '做一个情态补语的课堂小游戏', go: 'game' }],
  }
  let mode = 'plan'

  function renderHome() {
    const grid = $('#tb-grid')
    if (!grid.children.length) {
      for (const t of TOOLS) grid.append(h('button', { class: 'tb-item', onclick: () => openTool(t.id) }, h('i', { class: 'tb-ico' }, t.ico), h('b', null, t.name), h('span', null, t.sub)))
    }
    const simple = mode === 'simple'
    $$('#seg-level button').forEach((b) => b.classList.toggle('on', (b.dataset.level === 'simple') === simple))
    $('#seg-mode').hidden = simple
    $('#seg-arrow').hidden = simple
    $$('#seg-mode button').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode))
    $('#hm-hint').textContent = HINTS[mode]
    const box = $('#cp-chips')
    fill(box, ...CHIPS[mode].map((c) => h('button', { class: 'chip' + (c.plain ? ' plain' : ''), onclick: () => (c.tool ? openTool(c.tool) : go(c.go)) },
      c.pdf ? h('span', { class: 'pdf' }, 'PDF') : null, h('span', null, c.text, c.pdf ? h('small', null, '　带上教材 ' + c.pdf) : null))))
  }
  $('#seg-level').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.level === 'simple' ? 'simple' : (mode === 'simple' ? 'plan' : mode); renderHome() })
  $('#seg-mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.mode; renderHome() })

  /* ---------------- 路由 ---------------- */
  const CONV = {
    plan: { title: '制作 45 分钟教案', mode: '教案' },
    ppt: { title: '根据教案制作 PPT', mode: 'PPT' },
    vr: { title: '根据教案制作 VR 感 3D 游戏', mode: '游戏' },
    game: { title: '情态补语小游戏', mode: '游戏' },
  }
  let current = 'home'
  function go(where) {
    document.body.classList.remove('side-open')
    closePanel()
    stopReplay()
    current = where
    $$('.sd-list a').forEach((a) => a.classList.toggle('on', a.dataset.go === where))
    $('#home').hidden = where !== 'home'
    $('#chat').hidden = where === 'home'
    if (location.hash.slice(1) !== where) history.replaceState(null, '', '#' + where)
    if (where === 'home') return renderHome()
    $('#ch-title').textContent = CONV[where].title
    $('#ch-mode').textContent = CONV[where].mode + ' · 第 29 课'
    fill($('#ch-flow'))
    $('#ch-scroll').scrollTop = 0
    if (where === 'plan') startReplay(false)
    else staticConv(where)
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]')
    if (g) { e.preventDefault(); return go(g.dataset.go) }
    const a = e.target.closest('[data-act]')
    if (!a) return
    const act = a.dataset.act
    if (act === 'about') openAbout()
    else if (act === 'tools') openToolMenu()
    else if (act === 'modal-close') closeModal()
    else if (act === 'panel-close') closePanel()
    else if (act === 'side-open') document.body.classList.add('side-open')
    else if (act === 'side-close') document.body.classList.remove('side-open')
  })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else closePanel() } })

  /* ---------------- 对话里的各种块 ---------------- */
  const flow = () => $('#ch-flow')
  let stick = true
  $('#ch-scroll').addEventListener('scroll', () => { const s = $('#ch-scroll'); stick = s.scrollHeight - s.scrollTop - s.clientHeight < 140 }, { passive: true })
  function add(el, fresh) {
    if (fresh) el.classList.add('rise')
    flow().append(el)
    if (stick) { const s = $('#ch-scroll'); s.scrollTop = s.scrollHeight }
    return el
  }
  function userMsg(ev) {
    return h('div', { class: 'u-row' },
      ev.file ? h('span', { class: 'u-file' }, h('span', { class: 'pdf' }, 'PDF'), h('span', null, ev.file, h('small', null, ev.fileNote || ''))) : null,
      h('div', { class: 'u-msg' }, ev.text))
  }
  const where = (s) => '《' + s.book + '》' + (s.page ? ' · 第 ' + s.page + ' 页' : '')
  function sources(list, head) {
    if (!list || !list.length) return null
    return h('div', { class: 'bkc-src' }, head ? h('div', { class: 'bkc-cap' }, head) : null,
      list.map((s) => h('div', { class: 'bkc-bookmark', role: 'button', tabindex: 0, onclick: (e) => { e.stopPropagation(); openBook(s) } },
        h('span', { class: 'bkc-bm' }, '书'),
        h('div', null, h('div', { class: 'bkc-quote' }, '“' + s.quote + '”'),
          h('div', { class: 'bkc-where' }, where(s), s.author ? ' · ' + s.author.replace(/\s*编著$/, '') : '', h('span', { class: 'bkc-open' }, '看原文 ›'))))))
  }
  function quietRow(ev) {
    const hits = ev.hits
    const can = hits !== undefined
    const row = h('div', { class: 'q-row', 'data-x': can || null },
      h('span', { class: 'q-time' }, ev.time), h('span', null, h('span', { class: 'q-title' }, ev.title), ev.more ? h('span', { class: 'q-more' }, ' · ' + ev.more + (can ? ' ›' : '')) : null))
    const wrap = h('div', null, row)
    if (can) row.addEventListener('click', () => {
      const old = $('.q-detail', wrap)
      if (old) return old.remove()
      wrap.append(h('div', { class: 'q-detail' }, hits.length
        ? [sources(hits, '书库里翻到的（演示版每次只列几条，原话只留一小句）')]
        : h('div', { class: 'bkc-cap' }, '这次没翻到。没翻到也是有效结果，不会编出处。')))
    })
    return wrap
  }
  function cardDetail(c) {
    const out = []
    if (c.kind === 'weigh') {
      out.push(h('div', { class: 'bkc-cap' }, c.options.length + ' 条路 · 选了一条，没选的也留着'))
      out.push(h('div', { class: 'bkc-opts' }, c.options.map((o) => h('div', { class: 'bkc-opt', 'data-chosen': o.chosen || null },
        h('div', { class: 'bkc-opt-name' }, h('span', null, o.label), o.mine ? h('small', { class: 'bkc-mine' }, '自己想的') : null, o.chosen ? h('em', null, '选这条') : null),
        o.why ? h('div', { class: 'bkc-opt-why' }, o.why) : null,
        o.risk ? h('div', { class: 'bkc-opt-risk' }, (o.chosen ? '风险：' : '不选：') + o.risk) : null))))
      out.push(h('dl', { class: 'bkc-kv' }, h('dt', { 'data-k': 'choice' }, '选择'), h('dd', null, c.chose),
        h('dt', null, '依据'), h('dd', null, h('ul', null, (c.because || []).map((b) => h('li', null, b))))))
    } else {
      if (c.items) out.push(h('ul', { class: 'bkc-items' }, c.items.map((x) => h('li', null, x))))
      else if (c.body) out.push(h('div', null, c.body))
      const kv = []
      if (c.leads_to) kv.push(h('dt', { 'data-k': 'choice' }, '接下来要定'), h('dd', null, c.leads_to))
      if (c.not_chosen) kv.push(h('dt', { 'data-k': 'risk' }, '没选'), h('dd', null, c.not_chosen + (c.why_not ? '：' + c.why_not : '')))
      if (kv.length) out.push(h('dl', { class: 'bkc-kv' }, kv))
    }
    const src = sources(c.sources, '依据的原话')
    if (src) out.push(src)
    return h('div', { class: 'bkc-detail' }, out)
  }
  function cardRow(c) {
    const title = h('span', { class: 'bkc-title' })
    const more = h('span', { class: 'bkc-more' }, '›')
    const el = h('div', { class: 'bkc', 'data-tag': c.tag, 'data-minor': c.minor || null },
      h('div', { class: 'bkc-row', role: 'button', tabindex: 0, 'aria-expanded': 'false' },
        h('span', { class: 'bkc-dot' }), h('span', { class: 'bkc-tag' }, c.tagName), h('span', { class: 'bkc-main' }, title, more),
        h('span', { class: 'bkc-end' }, c.section ? h('span', { class: 'bkc-sec' }, c.section) : null, h('span', { class: 'bkc-time' }, c.time))))
    const toggle = () => {
      const old = $('.bkc-detail', el)
      if (old) { old.remove(); el.removeAttribute('data-open') } else { el.append(cardDetail(c)); el.setAttribute('data-open', '') }
      $('.bkc-row', el).setAttribute('aria-expanded', String(!old))
    }
    $('.bkc-row', el).addEventListener('click', toggle)
    $('.bkc-row', el).addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() } })
    el._title = title
    el._toggle = toggle
    return el
  }
  function thinking() {
    return h('div', { class: 'bkc bkc-think', 'data-tag': 'choose' }, h('div', { class: 'bkc-row', style: 'cursor:default' },
      h('span', { class: 'bkc-dot' }), h('span', { class: 'bkc-tag' }), h('span', { class: 'bkc-main' }, h('span', { class: 'bkc-title' }, '正在想'), h('span', { class: 'dots' }, h('i'), h('i'), h('i')))))
  }
  function deliver(title, sub, ico, open) {
    return h('button', { class: 'deliver', onclick: open }, h('span', { class: 'dl-ico' }, ico), h('span', null, h('b', null, title), h('small', null, sub)), h('span', { class: 'go' }, '打开看 ›'))
  }
  function nextBox(skip) {
    const items = [['ppt', '看按教案做的课件'], ['vr', '进 VR 晚会现场'], ['game', '玩情态补语小游戏'], ['plan', '看教案是怎么想出来的']].filter((x) => x[0] !== skip)
    return h('div', { class: 'next' }, h('b', null, '这节课还做了这些，接着看：'),
      h('div', null, items.map(([g, t]) => h('button', { class: 'chip', onclick: () => go(g) }, t)),
        h('button', { class: 'chip plain', onclick: () => openToolMenu() }, '八个小工具')))
  }

  /* ---------------- 回放（教案） ---------------- */
  let run = 0          // 换一次回放就加一，旧的那次自己停
  let paused = false
  function stopReplay() { run++; paused = false }
  function ctl(state) {
    const box = $('#ch-ctl')
    if (current !== 'plan') return fill(box)
    if (state === 'playing') fill(box, 
      h('button', { onclick: () => { paused = !paused; ctl('playing') } }, paused ? '▶ 继续' : '⏸ 暂停'),
      h('button', { class: 'pri', onclick: () => startReplay(true) }, '直接看结果'))
    else fill(box, h('button', { onclick: () => startReplay(false) }, '↺ 重新播放'))
  }
  async function typeInto(el, text, me, per) {
    el.classList.add('typing')
    for (let i = 1; i <= text.length; i++) {
      if (me !== run) return
      while (paused && me === run) await sleep(120)
      el.textContent = text.slice(0, i)
      if (stick && i % 6 === 0) { const s = $('#ch-scroll'); s.scrollTop = s.scrollHeight }
      await sleep(per)
    }
    el.classList.remove('typing')
  }
  async function wait(ms, me) {
    const end = Date.now() + ms
    while (Date.now() < end || paused) { if (me !== run) return false; await sleep(60) }
    return me === run
  }
  function askCard(ev, instant, done) {
    const picks = []
    let i = 0
    const box = h('div', { class: 'ask' })
    const finish = () => {
      const same = picks.every((p, k) => p === ev.recorded[k])
      const row = h('div', { class: 'ask-done' }, '？ 提问 · 3/3 已回答 ›')
      const wrap = h('div', null, row)
      row.addEventListener('click', () => {
        const old = $('.ask-list', wrap)
        if (old) return old.remove()
        wrap.append(h('div', { class: 'ask-list' }, ev.questions.map((q, k) => h('div', null, q.header + '：', h('b', null, ev.recorded[k])))))
      })
      box.replaceWith(wrap)
      if (!same) wrap.after(h('div', { class: 'a-note rise' }, '演示版的内容是录好的：接下来按当时那位老师的回答继续（' + ev.recorded.map((r) => r.replace('（推荐）', '')).join('；') + '）。正式版会按你选的来写。'))
      done()
    }
    if (instant) { picks.push(...ev.recorded); setTimeout(finish); return box }
    const draw = () => {
      const q = ev.questions[i]
      fill(box, 
        h('div', { class: 'ask-h' }, h('b', null, q.header), h('span', null, (i + 1) + ' / ' + ev.questions.length)),
        h('div', { class: 'ask-q' }, q.question),
        q.options.map((o, k) => h('button', { class: 'ask-opt', 'data-on': picks[i] === o.label || null, onclick: () => { picks[i] = o.label; draw() } },
          h('span', { class: 'ask-n' }, k + 1),
          h('span', null, h('b', null, o.label, o.label === ev.recorded[i] ? h('i', null, '当时老师选了这项') : null), h('small', null, o.description)))),
        h('div', { class: 'ask-f' },
          h('button', { class: 'pri', disabled: !picks[i] || null, onclick: () => { if (++i < ev.questions.length) draw(); else finish() } }, i + 1 < ev.questions.length ? '下一题' : '提交')))
      if (stick) { const s = $('#ch-scroll'); s.scrollTop = s.scrollHeight }
    }
    draw()
    return box
  }
  async function startReplay(instant) {
    const me = ++run
    paused = false
    stick = true
    fill(flow())
    closePanel()
    ctl(instant ? 'done' : 'playing')
    let tipped = false
    let think = null
    const unthink = () => { if (think) { think.remove(); think = null } }
    for (const ev of D.replay) {
      if (me !== run) return
      if (!instant && ev.type !== 'user') { unthink(); think = add(thinking(), true); if (!(await wait(ev.type === 'quiet' ? 260 : 620, me))) return; unthink() }
      if (ev.type === 'user') { add(userMsg(ev), !instant); if (!instant && !(await wait(500, me))) return }
      else if (ev.type === 'say' || ev.type === 'final') {
        const el = add(h('div', { class: 'a-say' }), !instant)
        if (instant) el.textContent = ev.text; else await typeInto(el, ev.text, me, 16)
      } else if (ev.type === 'quiet') add(quietRow(ev), !instant)
      else if (ev.type === 'card') {
        const el = add(cardRow(ev), !instant)
        if (instant) el._title.textContent = ev.title
        else {
          await typeInto(el._title, ev.title, me, 24)
          if (me !== run) return
          if (!tipped && ev.tag === 'check') { tipped = true; add(h('div', { class: 'tip' }, '↑ 每一行都能点开，看它当时怎么想的'), true) }
          if (ev.kind === 'weigh') { el._toggle(); if (stick) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (!(await wait(2600, me))) return }
        }
      } else if (ev.type === 'ask') {
        await new Promise((res) => add(askCard(ev, instant, res), !instant))
        if (me !== run) return
      } else if (ev.type === 'write') add(h('div', { class: 'w-row' }, '✎ 写入 · ', h('u', null, ev.name), ' ' + ev.size, h('span', { class: 'plus' }, ev.plus)), !instant)
      else if (ev.type === 'deliver') add(deliver(ev.name, '教案 · 十个部分 · 45 分钟 · 正式版可导出 Word', '案', () => openPlan()), !instant)
    }
    if (me !== run) return
    add(nextBox('plan'), !instant)
    ctl('done')
    if (instant) { $('#ch-scroll').scrollTop = 0; stick = false }
    else if (window.innerWidth > 1100) openPlan()
  }

  /* ---------------- 另外三个对话：只给成品，过程没有录 ---------------- */
  function staticConv(key) {
    ctl('done')
    stick = false
    const note = (t) => h('div', { class: 'a-note' }, t)
    if (key === 'ppt') {
      add(userMsg({ text: '根据教案制作 PPT' }))
      add(note('演示版没有录这一段的过程，直接给当时做好的课件。正式版里智能体会先列大纲请老师确认，再一页页做，生词按本课词表来。'))
      add(deliver('课件 · 晚会开得非常成功', '共 39 页，演示版选了 16 页 · 正式版导出 PPTX', 'P', openSlides))
      openSlides()
    } else if (key === 'vr') {
      add(userMsg({ text: '根据教案制作 VR 感 3D 游戏' }))
      add(note('演示版没有录这一段的过程，直接给当时做好的 VR 场景课件。场景图由 AI 画成一整圈，圆点、词卡、对话和小测都是这节课的内容。'))
      add(deliver('VR 晚会现场', '拖动环顾一整圈 · 点圆点看词卡、听句子 · 可在手机上玩', 'VR', () => openPlay('vr')))
      openPlay('vr')
    } else {
      add(userMsg({ text: '做一个情态补语的课堂小游戏' }))
      add(note('演示版没有录这一段的过程，直接给当时做好的小游戏。'))
      add(deliver('晚会掌声裁判', '情态补语小游戏 · 60 秒 · 句子对就鼓掌，错了挑出对的', '玩', () => openPlay('game')))
      openPlay('game')
    }
    add(nextBox(key))
  }

  /* ---------------- 右侧面板 ---------------- */
  function openPanel(title, sub, body, link) {
    $('#pn-title').textContent = title
    $('#pn-sub').textContent = sub || ''
    const a = $('#pn-open')
    a.hidden = !link
    if (link) a.href = link
    fill($('#pn-body'), ...[].concat(body))
    $('#pn-body').scrollTop = 0
    $('#panel').hidden = false
    document.body.classList.add('panel-open')
  }
  function closePanel() { $('#panel').hidden = true; document.body.classList.remove('panel-open'); fill($('#pn-body')) }
  function openPlan() {
    openPanel('《晚会开得非常成功》（课文一）教案', '这次备课写出来的教案全文', [
      h('div', { class: 'pn-note' }, '这是那次备课写出的教案原文。正式版按固定版式导出 Word。'),
      h('div', { class: 'paper', html: D.planHtml })])
  }
  function pagerView(prefix, n, cls) {
    let i = 1
    const img = h('img', { alt: '' })
    const num = h('span')
    const show = (k) => { i = (k + n - 1) % n + 1; img.src = prefix + i + '.jpg'; num.textContent = '第 ' + i + ' / ' + n + ' 页' }
    show(1)
    return h('div', null, h('div', { class: cls || 'sheet' }, img),
      n > 1 ? h('div', { class: 'pager' }, h('button', { onclick: () => show(i - 1), 'aria-label': '上一页' }, '‹'), num, h('button', { onclick: () => show(i + 1), 'aria-label': '下一页' }, '›')) : null)
  }
  function openSlides() {
    const n = D.slides
    const src = (k) => 'assets/slides/p' + String(k).padStart(2, '0') + '.jpg'
    let i = 1
    const img = h('img', { alt: '课件' })
    const num = h('span')
    const thumbs = h('div', { class: 'deck-thumbs' })
    const show = (k) => { i = (k + n - 1) % n + 1; img.src = src(i); num.textContent = '第 ' + i + ' / ' + n + ' 页'; $$('img', thumbs).forEach((t, x) => t.classList.toggle('on', x + 1 === i)) }
    for (let k = 1; k <= n; k++) thumbs.append(h('img', { src: src(k), loading: 'lazy', alt: '', onclick: () => show(k) }))
    show(1)
    openPanel('课件 · 晚会开得非常成功', '共 39 页，演示版选了 16 页', [
      h('div', { class: 'pn-note' }, '课件由智能体按教案做出。演示版没有放含课文全文的页和带人像配图的页。'),
      h('div', { class: 'deck' }, h('div', { class: 'deck-stage' }, img),
        h('div', { class: 'deck-nav' }, h('button', { onclick: () => show(i - 1), 'aria-label': '上一页' }, '‹'), num, h('button', { onclick: () => show(i + 1), 'aria-label': '下一页' }, '›')), thumbs)])
  }
  function openPlay(which) {
    const url = 'assets/play/' + which + '.html'
    const isVr = which === 'vr'
    openPanel(isVr ? 'VR 晚会现场' : '晚会掌声裁判 · 情态补语小游戏', isVr ? '按住拖动可以转一整圈；点圆点看词卡' : '句子对就鼓掌，错了挑出对的那句',
      [isVr ? h('div', { class: 'pn-note' }, '场景图为 AI 生成。朗读用的是你浏览器自带的中文语音。') : null,
        h('iframe', { src: url, title: isVr ? 'VR 晚会现场' : '小游戏', allow: 'fullscreen; microphone' })], url)
  }
  function openBook(s) {
    const bars = (n) => Array.from({ length: n }, (_, k) => h('div', { class: 'bar', style: 'width:' + [96, 88, 100, 92, 70, 98, 84, 100, 60][k % 9] + '%' }))
    openPanel('《' + s.book + '》', (s.author ? s.author + ' · ' : '') + (s.page ? '第 ' + s.page + ' 页' : ''), [
      h('div', { class: 'pn-note' }, '书页示意：演示版不放书的正文，只留智能体引用的那一句。'),
      h('div', { class: 'book' }, s.label ? h('span', { class: 'book-tag' }, s.label) : null, bars(4),
        h('p', { style: 'margin:14px 0' }, h('span', { class: 'book-hl' }, s.quote)), bars(7),
        h('div', { class: 'book-foot' }, '正式版里，点“看原文”会翻到这本书的这一页，引的那句标黄，还可以前后翻页、看目录。书库现有 124 本国际中文教学用书。'))])
  }

  /* ---------------- 小工具 ---------------- */
  const T = D.tools
  function openModal(title, sub, body) {
    $('#md-title').textContent = title
    $('#md-sub').textContent = sub || ''
    fill($('#md-body'), ...[].concat(body))
    $('#md-body').scrollTop = 0
    $('#modal').hidden = false
  }
  function closeModal() { $('#modal').hidden = true; fill($('#md-body')) }
  const lv = (ls) => (ls && ls.length ? ls.map((l) => h('span', { class: 'lv', 'data-l': l }, l)) : h('span', { class: 'lv' }, '表外'))
  const fld = (label, ...kids) => h('div', { class: 'fld' }, h('label', null, label), kids)
  /** 一排选项：选了哪个就调 on(值) */
  function opts(list, cur, on, col) {
    const box = h('div', { class: 'opts' })
    const draw = (v) => fill(box, ...list.map((o) => h('button', { class: (col ? 'col ' : '') + (o[0] === v ? 'on' : ''), onclick: () => { draw(o[0]); on(o[0]) } }, o[1])))
    draw(cur)
    return box
  }
  const twoCol = (l, r) => h('div', { class: 'tool' }, h('div', { class: 'tool-l' }, l), h('div', { class: 'tool-r' }, r))
  const dl = () => h('button', { class: 'dl', disabled: true }, '下载 PDF（正式版才有）')
  const wordChips = (ws) => h('div', { class: 'wchips' }, ws.map((w) => h('span', null, w)))

  const VIEWS = {
    words() {
      return ['本课词表', '这节课的 12 个生词。做词卡、练习、课件、游戏都从这张表取词', h('div', { class: 'tool-one' },
        h('table', { class: 'grid' }, h('thead', null, h('tr', null, h('th', null, '汉字'), h('th', null, '拼音'), h('th', null, '英文'), h('th', null, '等级'), h('th', { class: 'hide-m' }, '读音出处'))),
          h('tbody', null, T.words.map((w) => h('tr', null, h('td', { class: 'hz' }, w.hanzi), h('td', { class: 'py' }, w.pinyin), h('td', null, w.english), h('td', null, lv(w.levels)),
            h('td', { class: 'sm hide-m' }, w.from === '老师确认过的' ? h('span', { class: 'badge' }, '老师确认过的') : w.from))))),
        h('div', { class: 'info' }, '拼音不让 AI 写：读音照《国际中文教育中文水平等级标准》词表，一个音节一个空格。多音字（这课的“得”）系统会提醒老师核对，老师确认后全课通用。'))]
    },
    level() {
      const out = h('div')
      const show = (k) => {
        const g = T.levels[k]
        fill(out, h('table', { class: 'grid' }, h('thead', null, h('tr', null, h('th', null, '词'), h('th', null, '拼音'), h('th', null, '等级'))),
          h('tbody', null, g.rows.map((r) => h('tr', null, h('td', { class: 'hz' }, r.term), h('td', { class: 'py' }, r.pinyin), h('td', null, lv(r.levels)))))),
        h('div', { class: 'info' }, '出处：' + g.source))
      }
      show(0)
      return ['查等级', '查一个词在《等级标准》里是几级', h('div', { class: 'tool-one' },
        fld('要查的词（演示版给了两组，点一下换）', opts(T.levels.map((g, k) => [k, g.q]), 0, show, true)), out)]
    },
    pinyin() {
      const out = h('div')
      const show = (k) => {
        const p = T.pinyins[k]
        const syl = p.pinyin.split(/\s+/).map((s) => s.replace(/[.,!?;:，。！？；：]/g, '')).filter(Boolean)
        const chars = Array.from(p.text)
        const cjk = chars.filter((c) => /[\u4e00-\u9fff]/.test(c))
        let body
        if (cjk.length === syl.length) { let n = 0; body = chars.map((c) => (/[\u4e00-\u9fff]/.test(c) ? h('ruby', null, c, h('rt', null, syl[n++].toLowerCase())) : c)) }
        else body = [p.text, h('div', { style: 'font-size:15px;font-family:var(--font);color:var(--navy)' }, p.pinyin)]
        fill(out, h('div', { class: 'ruby' }, body), h('div', { class: 'pre', style: 'margin-top:10px' }, p.pinyin),
          p.polyphones.length ? h('div', { class: 'info', style: 'background:var(--warn-bg);color:#7a5a12' }, '请核对多音字：' + p.polyphones.join('；')) : null,
          h('div', { class: 'info' }, Object.entries(p.sources).map(([k, v]) => h('div', null, k + '：' + v))))
      }
      show(0)
      return ['加拼音', '读音照《等级标准》词表，一个音节一个空格', h('div', { class: 'tool-one' },
        fld('要注音的句子（演示版给了两句）', opts(T.pinyins.map((p, k) => [k, p.text]), 0, show, true)), out)]
    },
    exercise() {
      let type = 'cloze', ver = 's'
      const r = h('div'), txt = h('div', { class: 'pre' }), ok = h('div', { class: 'ok' })
      const show = () => { fill(r, pagerView('assets/tools/ex-' + type + '-' + ver + '-', 1)); txt.textContent = T.exercise[type].items_text; ok.textContent = T.exercise[type].check }
      show()
      return ['做练习', '出题全按规则做，不靠 AI 编；学生版、教师版是同一份题', twoCol([
        fld('题型', opts([['cloze', '挖空'], ['order', '连词成句'], ['match', '配对']], type, (v) => { type = v; show() })),
        fld('版本', opts([['s', '学生版'], ['t', '教师版（带答案）']], ver, (v) => { ver = v; show() })),
        fld('题目的文字版（正式版里老师可以直接改某一道题）', txt), ok, dl()], r)]
    },
    cards() {
      let v = 'pic'
      const r = h('div'), ok = h('div', { class: 'ok' })
      const show = () => { fill(r, pagerView('assets/tools/cards-' + v + '-', 4)); ok.textContent = v === 'pic' ? '配图为 AI 生成，生成后有一道把关；汉字、拼音、英文从 PDF 里原样读回核对。' : T.cards[v] }
      show()
      return ['做词卡', '一页三张，打印出来沿虚线裁开', twoCol([
        fld('版本', opts([['pic', '讲解 · 带配图'], ['jj', '讲解（字＋拼音＋英文）'], ['rd', '认读（学生写拼音）'], ['hy', '回忆（学生写汉字）']], v, (x) => { v = x; show() }, true)),
        fld('用哪些词', wordChips(T.words.map((w) => w.hanzi))), ok, dl()], r)]
    },
    copybook() {
      let g = 'mi'
      const r = h('div')
      const show = () => fill(r, pagerView('assets/tools/cb-' + g + '-', 2))
      show()
      const c = T.copybook
      return ['做字帖', c.row, twoCol([
        fld('格子', opts([['mi', '米字格'], ['tian', '田字格']], g, (x) => { g = x; show() })),
        fld('要写的字（等级和手写要求只给老师看，不印在字帖上）', h('table', { class: 'grid' }, h('tbody', null, c.chars.map((x) => h('tr', null, h('td', { class: 'hz' }, x.char), h('td', { class: 'py' }, x.pinyin), h('td', { class: 'sm' }, x.level + ' · ' + x.hand)))))),
        h('div', { class: 'info' }, c.hand_note), h('div', { class: 'ok', style: 'margin-top:8px' }, c.check), dl()], r)]
    },
    uno() {
      const u = T.uno
      return ['中文 UNO', u.rules, twoCol([
        fld('用哪些词', wordChips(['结束', '轻松', '成功', '饮料', '痛快', '表演', '故事'])),
        fld('这副牌', h('div', { class: 'pre' }, u.deck)), fld('玩法', h('div', { class: 'pre' }, u.rules + '。跳过、反转、加两张、万能牌都有。')),
        h('div', { class: 'ok' }, u.check), dl()], pagerView('assets/tools/uno-', 6))]
    },
    radical() {
      const x = T.radical
      return ['部首卡', '部首标上颜色，再把字拆成两部分', twoCol([
        fld('这次做了', h('div', { class: 'pre' }, x.count + ' 张卡，一页 6 张')),
        h('div', { class: 'info' }, x.note), h('div', { class: 'ok', style: 'margin-top:8px' }, x.check), dl()], pagerView('assets/tools/radical-', 3))]
    },
  }
  function openTool(id) { const [title, sub, body] = VIEWS[id](); openModal(title, sub, body) }
  function openToolMenu() {
    openModal('小工具', '点开直接做，不用经过智能体', h('div', { class: 'tool-one' }, h('div', { class: 'tb-grid', style: 'margin:0' },
      TOOLS.map((t) => h('button', { class: 'tb-item', onclick: () => openTool(t.id) }, h('i', { class: 'tb-ico' }, t.ico), h('b', null, t.name), h('span', null, t.sub))))))
  }
  function openAbout() {
    openModal('关于演示版', '', h('div', { class: 'about' },
      h('img', { src: 'assets/img/logo.webp', alt: '靓中文 Lit Chinese' }),
      h('p', { style: 'text-align:center' }, '靓中文（Lit Chinese）· 国际中文教师备课智能体'),
      h('h3', null, '这是什么'),
      h('p', null, '一个给国际中文教师用的备课助手：老师给一课教材，它和老师一起写教案、做课件、做课堂游戏和打印材料。它的特别之处是把“怎么想的”摆出来——停下来检查什么、查了哪本书、几种做法里选了哪种、没选的为什么不选。'),
      h('h3', null, '演示版和正式版的区别'),
      h('ul', null,
        h('li', null, '演示版的内容全部是预设的：回放的是一次真实备课（《发展汉语（第二版）初级综合（Ⅰ）》第 29 课），成品也是那节课当时做出来的。'),
        h('li', null, '不接模型，所以不能自由提问；小工具的选项只有做好的那几种。'),
        h('li', null, '不放教材和书库的正文：书里的原话只留智能体引用的一小句，标了书名和页码；“看原文”是示意页。'),
        h('li', null, '课件、词卡、VR 场景里的配图由 AI 生成。')),
      h('h3', null, '研发团队'),
      h('p', null, '北京语言大学 梁宇教授团队'),
      h('p', null, '系统维护：卢晓妍（北京语言大学）'),
      h('h3', null, '开源代码'),
      h('p', null, '完整系统的代码已开源（MIT 许可）：https://github.com/Lit-Chinese/beike-agent-open'),
      h('h3', null, '资助'),
      h('p', null, '北京语言大学研究生创新基金（中央高校基本科研业务费专项资金）项目成果（26YCX045）：“基于教学思维链的国际中文教师实训智能体构建与应用研究”，项目负责人：卢晓妍。'),
      h('h3', null, '如何引用'),
      h('p', null, '梁宇, 卢晓妍, 等. 靓中文·备课智能体（演示版）[CP/OL]. 北京: 北京语言大学, 2026[2026-12-19]. https://github.com/Lit-Chinese/beike-agent-demo.')))
  }

  /* ---------------- 开始 ---------------- */
  if (!location.hash || location.hash === '#cover') { location.replace('cover.html'); return }
  const fromHash = () => { const k = location.hash.slice(1); return CONV[k] ? k : 'home' }
  window.addEventListener('hashchange', () => { if (location.hash === '#cover') return location.replace('cover.html'); if (fromHash() !== current) go(fromHash()) })
  go(fromHash())
})()
