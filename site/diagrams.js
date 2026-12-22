// Progressive enhancement of the labelled relationships in diagrams.py.
// A rail diagram keeps the full Chinese labels in normal, reflowable text.
;(function () {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = (name, cls, d) => {
    const el = document.createElementNS(ns, name)
    el.setAttribute('class', cls)
    if (d) el.setAttribute('d', d)
    return el
  }
  const text = (cls, label) => {
    const el = document.createElement('span')
    el.className = cls
    el.textContent = label
    return el
  }
  const signs = {next:'↓', dash:'⇣', both:'↕', join:'│', stop:'中断', note:'注记'}
  const verbs = {next:'指向', dash:'虚线指向', both:'双向连接', join:'关联', stop:'中断', note:'注记'}

  // Pack non-overlapping intervals onto one track. Reserve the innermost
  // tracks for adjacent nodes, the outside for long jumps and back edges.
  function allocate(edges) {
    const spans = edges.map(e => ({
      e, lo: Math.min(+e.from, +e.to), hi: Math.max(+e.from, +e.to)
    })).sort((a, b) => (a.hi - a.lo) - (b.hi - b.lo))
    const tracks = []
    for (const {e, lo, hi} of spans) {
      let lane = 0
      while (tracks[lane]?.some(([a,b]) => lo <= b && a <= hi)) lane++
      if (!tracks[lane]) tracks[lane] = []
      tracks[lane].push([lo, hi])
      e.track = lane
    }
    return tracks.length
  }

  function drawLink(e, path, x1, y1, x2, y2, dir) {
    const head = (x,y,d) => `M${x-d*5} ${y-3}L${x} ${y}l${-d*5} 3`
    const cross = `M${x2-3} ${y2-3}l6 6m-6 0l6 -6`
    const g = svg('g', 'dg-wire dg-wire-' + e.style)
    if (e.box.getAttribute('aria-pressed') === 'true') g.classList.add('dg-active')
    g.append(svg('path', 'dg-trace', path))
    if (e.style === 'both') g.append(svg('path', 'dg-head', head(x1,y1,1)))
    else g.append(svg('path', 'dg-dot', `M${x1} ${y1}h.01`))
    if (e.style === 'note' || e.style === 'join') g.append(svg('path', 'dg-dot', `M${x2} ${y2}h.01`))
    else g.append(svg('path', 'dg-head', e.style === 'stop' ? cross : head(x2,y2,dir)))
    e.wire = g
    return g
  }

  function drawGraph(edges, lanes, width, center) {
    const x = width - 4
    const gap = Math.min(12, (width - 24) / Math.max(1,lanes - 1))
    return edges.map(e => {
      const y1 = center(e.origin.querySelector('.dg-no')) + 5
      const y2 = center(e.target.querySelector('.dg-no')) - 5
      const bend = x - 14 - gap * e.track
      const r = Math.min(8, Math.abs(y2 - y1)/2), dy = Math.sign(y2 - y1) * r
      const d = `M${x} ${y1}H${bend+r}q-${r} 0 -${r} ${dy}V${y2-dy}q0 ${dy} ${r} ${dy}H${x}`
      return drawLink(e, d, x, y1, x, y2, 1)
    })
  }

  function drawTime(edges, actors, width, height, center) {
    const index = key => key.charCodeAt(0) - 65
    const x = id => (index(id)+.5) * width / actors.length
    const lines = actors.map(actor => {
      const lane = svg('path','dg-life',`M${x(actor.dataset.no)} 0V${height}`)
      if (actor.dataset.role) lane.dataset.role = actor.dataset.role
      return lane
    })
    for (const e of edges) {
      const x1 = x(e.from), x2 = x(e.to), y = center(e.box)
      if (x1 === x2 && e.style !== 'note') {
        const dir = index(e.from) === actors.length-1 ? 1 : -1
        const dx = -dir * Math.min(16, .72 * width / actors.length)
        lines.push(drawLink(e,`M${x1} ${y-6}h${dx}v12H${x1}`, x1, y-6, x1, y+6, dir))
      } else {
        lines.push(drawLink(e,`M${x1} ${y}H${x2}`, x1,y,x2,y,Math.sign(x2-x1)))
      }
    }
    return lines
  }

  function enhance(figure) {
    const timed = figure.dataset.dg === 'sequence'
    const view = figure.querySelector('.dg-window')
    const body = view.querySelector('.dg-body')
    const nodes = [...figure.querySelectorAll(timed ? '.dg-actors > div' : '.dg-row')]
    const byKey = new Map(nodes.map(el => [el.dataset.no, el]))
    const label = el => el.dataset.no + '　' + el.querySelector('.dg-name').textContent
    const edges = [...figure.querySelectorAll('[data-seq]')].sort((a,b)=>a.dataset.seq-b.dataset.seq)
      .map(box => {
        const from = timed ? box.dataset.no : box.closest('.dg-row').dataset.no
        const {to, line:style} = box.dataset
        const origin = byKey.get(from), target = byKey.get(to)
        const via = box.querySelector('.dg-via')?.textContent || ''
        const scopes = []
        if (timed) {
          for (let block = box.parentElement; block?.classList.contains('dg-block'); block = block.parentElement) {
            const heading = block.firstElementChild
            if (heading?.classList.contains('dg-branch')) scopes.unshift(heading.textContent)
          }
        }
        const context = scopes.join(' · ')
        box.setAttribute('aria-label', [context, label(origin), verbs[style], label(target), via].filter(Boolean).join('，'))
        box.setAttribute('aria-pressed','false')
        box.disabled = false
        return {box, origin, target, from, to, style, via, context}
      })
    const lanes = timed ? 0 : allocate(edges)
    const chart = svg('svg','dg-chart')
    chart.setAttribute('aria-hidden','true')
    chart.setAttribute('focusable','false')
    body.prepend(chart)
    const axis = document.createElement('div')
    if (timed) {
      axis.className = 'dg-axis'
      axis.setAttribute('aria-hidden','true')
      nodes.forEach(el => axis.append(text('',el.dataset.no)))
      figure.style.setProperty('--dg-actors',nodes.length)
      view.prepend(axis)
    } else {
      figure.style.setProperty('--dg-lanes',lanes)
    }

    const controls = document.createElement('div')
    controls.className = 'dg-controls'
    controls.innerHTML = `<div class="dg-bar" role="group" aria-label="逐条读图">
      <button type="button" data-dg-action="back" aria-label="上一条" disabled>←</button>
      <span class="dg-progress">逐条看</span>
      <button type="button" data-dg-action="forward" aria-label="下一条">→</button>
      <button type="button" data-dg-action="reset" disabled>总览</button>
      <button type="button" data-dg-action="expand" aria-expanded="false">展开全图</button>
    </div><div class="dg-inspect" role="status" aria-atomic="true"></div>`
    view.before(controls)
    const [prev, next, reset, expand] = controls.querySelectorAll('button')
    const progress = controls.querySelector('.dg-progress')
    const detail = controls.querySelector('.dg-inspect')
    figure.classList.add('dg-ready')
    let current = -1

    function render() {
      const width = chart.clientWidth
      if (!width) return
      const rect = body.getBoundingClientRect()
      const center = el => {
        const bounds = el.getBoundingClientRect()
        return Math.round(bounds.top + bounds.height/2 - rect.top)
      }
      chart.replaceChildren(...(timed ?
        drawTime(edges,nodes,width,rect.height,center) :
        drawGraph(edges,lanes,width,center)))
      if (current >= 0) chart.append(edges[current].wire)
      expand.hidden = !figure.classList.contains('dg-open') && view.scrollHeight <= view.clientHeight + 1
    }

    function select(i, follow = false) {
      if (i < -1 || i >= edges.length) return
      current = i
      const active = edges[i]
      figure.classList.toggle('dg-focused', !!active)
      nodes.forEach(el => el.classList.toggle('dg-active', el === active?.origin || el === active?.target))
      edges.forEach(e => {
        e.box.setAttribute('aria-pressed', String(e === active))
        e.wire?.classList.toggle('dg-active', e === active)
      })
      detail.replaceChildren()
      const focused = document.activeElement
      prev.disabled = i < 1
      next.disabled = i === edges.length-1
      reset.disabled = !active
      if ([prev,next,reset].includes(focused) && focused.disabled)
        (next.disabled ? prev : next).focus({preventScroll:true})
      progress.textContent = active ? `${i+1} / ${edges.length}` : '逐条看'
      if (!active) {
        view.scrollTop = 0
        return
      }
      if (active.wire) chart.append(active.wire)
      const {origin,target,style,via,context} = active
      const relation = signs[style] + (via ? '　'+via : '')
      if (context) detail.append(text('dg-context',context))
      detail.append(text('dg-endpoint',label(origin)),text('dg-relation',relation))
      if (style !== 'note' || target !== origin) detail.append(text('dg-endpoint',label(target)))
      const row = timed ? active.box : origin
      if (!figure.classList.contains('dg-open')) {
        const position = row.getBoundingClientRect().top - view.getBoundingClientRect().top
        const top = axis.offsetHeight + 8
        if (position < top || position + row.offsetHeight > view.clientHeight-8)
          view.scrollTop += position - top - 12
      } else if (follow) {
        const rect = row.getBoundingClientRect()
        if (rect.top < controls.getBoundingClientRect().bottom || rect.bottom > window.innerHeight)
          row.scrollIntoView({block:'center'})
      }
    }

    function click(event) {
      const btn = event.target.closest('button')
      if (!btn || btn.disabled) return
      if (btn === expand) {
        const open = figure.classList.toggle('dg-open')
        expand.textContent = open ? '收起全图' : '展开全图'
        expand.setAttribute('aria-expanded', String(open))
        if (!open && controls.getBoundingClientRect().bottom < 0) figure.scrollIntoView({block:'start'})
      } else if (btn === prev) select(current - 1,true)
      else if (btn === next) select(current + 1,true)
      else if (btn === reset) select(-1)
      else if (btn.hasAttribute('data-seq')) select(+btn.dataset.seq === current ? -1 : +btn.dataset.seq)
    }
    controls.onkeydown = event => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        select(current + (event.key === 'ArrowLeft' ? -1 : 1),true)
      }
    }
    figure.addEventListener('click',click)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(render) : null
    if (observer) {
      observer.observe(body)
      observer.observe(view)
    }
    else {
      render()
      window.addEventListener('resize',render)
    }
    return () => {
      observer?.disconnect()
      if (!observer) window.removeEventListener('resize',render)
      figure.removeEventListener('click',click)
      controls.remove()
      chart.remove()
      axis.remove()
      figure.classList.remove('dg-ready','dg-open','dg-focused')
      nodes.forEach(n => n.classList.remove('dg-active'))
      edges.forEach(e => { e.box.disabled = true; e.box.removeAttribute('aria-pressed') })
    }
  }

  window.mountDiagrams = scope => {
    const cleanup = [...scope.querySelectorAll('figure.dg:not(.dg-ready)')].map(enhance)
    return () => cleanup.forEach(stop => stop())
  }
})()
