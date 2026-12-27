const $ = selector => document.querySelector(selector)
const nav = $('#nav')
const header = $('header')
function highlight(){
  const links = [...nav.children]
  const threshold = header.offsetHeight + 22
  const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 3
  // Several section links can share the same scroll position near the footer.
  const target = links.find(a => a.hash === location.hash)
  const active = atBottom
    ? (target && $(target.hash).getBoundingClientRect().top >= header.offsetHeight - 2 ? target : links.at(-1))
    : links.filter(a => $(a.hash).getBoundingClientRect().top <= threshold).at(-1)
  for (const a of links) {
    if(a===active) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
addEventListener('hashchange',highlight)

// Two 4 × 8 blocks share each slice of the cube. Both views use the same tokens.
const blockRows = 4
const blockColumns = 8
const blockSize = blockRows * blockColumns
const blockCount = 16
const panel = $('#blocks')
const c = panel.getContext('2d')
const scale = Math.min(2, window.devicePixelRatio || 1)
panel.width = 760 * scale
panel.height = 560 * scale
c.scale(scale,scale)
let elapsed = 6800
let running = !matchMedia('(prefers-reduced-motion: reduce)').matches
let grid = false, visible = true, last = 0, frameId = 0

// Pre-render the beveled faces once so animation only needs to move the tiles.
function tile(top, left, right, edge) {
  const image = document.createElement('canvas')
  image.width = image.height = 128
  const ctx = image.getContext('2d')
  ctx.scale(2,2)
  ctx.translate(32,32)
  function face(points, colors) {
    const paint = ctx.createLinearGradient(-24,-16,20,24)
    colors.forEach((color,i)=>paint.addColorStop(i/(colors.length-1),color))
    ctx.beginPath()
    for(const [x,y] of points) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fillStyle = paint
    ctx.fill()
    ctx.lineWidth = .9
    ctx.strokeStyle = edge
    ctx.stroke()
  }
  face([[-23,-10],[0,1],[0,26],[-23,15]],left)
  face([[23,-10],[0,1],[0,26],[23,15]],right)
  face([[-23,-10],[0,-21],[23,-10],[0,1]],top)
  return image
}
const blue = tile(['#bcf4ff','#458cff','#1656f9'],['#2364ff','#1353ef','#0a35be'],['#4fbaff','#165cef','#1041db'],'#8dccffb3')
const deep = tile(['#86ccff','#2c67ff','#254ffe'],['#174dce','#133ebc','#0a2d9e'],['#2b8cff','#1955de','#062b8f'],'#7aafff9c')
const ice = tile(['#c4ffff','#43edff','#09e1ed'],['#23eaff','#00b6ca','#028fb8'],['#bdffff','#32eaff','#03caca'],'#ccffff')
const light = tile(['#ffffff','#c9ffff','#6eeeff'],['#85ffff','#09d0fc','#0088e6'],['#e0ffff','#42f6ff','#2fdbff'],'#ffffff')
const glass = tile(['#ffffff','#e3f1ff'],['#c8e0ff','#8db2f4'],['#9dc4ff','#e1edff'],'#ffffffee')
const tokens = []
function random(n) {
  const value = Math.sin(n*217.27+11)*4713.14
  return value-Math.floor(value)
}
for(let z=0; z<blockColumns; z++) {
  for(let row=0; row<2*blockRows; row++) {
    for(let slice=blockCount/2-1; slice>=0; slice--) {
      const block = 2*slice + Math.floor(row/blockRows)
      const index = block*blockSize + (row%blockRows)*blockColumns + z
      tokens.push({
        row: row%blockRows, block, z,
        x: 354+(slice+row-7)*25,
        y: 375+(row-slice)*12-z*28,
        seed: random(index),
        drift: random(index+521),
        size: random(index+1511)
      })
    }
  }
}

function line(x,y,endX,endY,color,width=1) {
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(endX,endY)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function glow(x,y,width,height,color) {
  c.save()
  c.translate(x,y)
  c.scale(width,height)
  const gradient=c.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=gradient
  c.fillRect(-1,-1,2,2)
  c.restore()
}
function drawGrid(active,t) {
  for(const {block,row,z,seed} of tokens) {
    const x = 61+164*(block%4)+18*z
    const y = 111+102*Math.floor(block/4)+18*row
    c.fillStyle = block<active ? '#407cff' : '#c1d6fa'
    if(block===active) c.fillStyle = seed<t ? '#65e5ed' : '#00b9ca'
    c.beginPath()
    c.roundRect(x,y,15,15,2)
    c.fill()
  }
  c.fillStyle='#223c65'
  c.font='500 19px Inter, sans-serif'
  c.fillText(blockSize+' tokens per block',61,82)
  c.font='17px monospace'
  c.fillText('Block '+(active+1)+' / '+blockCount,556,82)
}
function draw() {
  const phase = elapsed/900%blockCount
  const active = Math.floor(phase)
  const t = phase-active
  c.clearRect(0,0,760,560)
  if(grid) return drawGrid(active,t)
  const seconds=elapsed/1000
  glow(357,424,320,100,'#266aff38')
  glow(380,260,340,270,'#81c2ff30')
  for(let offset=-8;offset<=8;offset++) {
    const y=415+offset*24
    for(const slope of [-.48,.48]) {
      line(20,y-335*slope,690,y+335*slope,'#518bfd21')
    }
  }
  // Project a registration grid under the stack.
  for(const radius of [201,211,239]) {
    for(const sign of [-1,1]) {
      line(354-radius,414,354,414+sign*radius*.48,'#478cff69')
      line(354,414+sign*radius*.48,354+radius,414,'#478cff69')
    }
  }
  for(let i=0;i<180;i++) {
    const x=46+random(i)*658
    const y=42+random(i+460)*447
    const alpha=.35+.3*Math.sin(i+seconds*1.4)
    const size=i%13===0 ? 3 : 1.5
    c.fillStyle='rgba(54,131,255,'+alpha+')'
    c.fillRect(x,y,size,size)
    if(i%9===0) line(x,y,x-25,y+12,'#74baff44')
  }
  c.save()
  c.translate(0,Math.sin(seconds)*4)
  for(const token of tokens) {
    const {block,x,y,seed,drift,size} = token
    const distance = Math.max(0, block-phase)
    const spread = Math.min(1,distance/8)
    const travel = spread*spread*(.09+drift**4)
    const dx = travel*(32+size*126)
    const dy = -travel*(36+seed*39)+spread*Math.sin(seconds+seed*10)*4
    const factor = 1-travel*.58
    let sprite = seed>.55 ? deep : blue
    if(block===active) sprite=seed<t ? light : ice
    if(block>active) sprite=glass
    if(dx>45) line(x,y,x+dx,y+dy,'#6eafff35')
    c.globalAlpha = block>active ? .99-.04*spread : 1
    const side=64*factor
    c.drawImage(sprite,x+dx-side/2,y+dy-side/2,side,side)
  }
  c.globalAlpha=1
  const slice = Math.floor(active/2)
  const row = (active%2)*blockRows
  const left=179+25*(slice+row), top=179+12*(row-slice)
  c.globalCompositeOperation='screen'
  glow(left+38,top+18,80,44,'#00bdef4f')
  glow(left+75,top+130,48,150,'#03ceff44')
  c.restore()
}
function render(time){
  if(last && time-last<32){frameId=requestAnimationFrame(render);return}
  if(last) elapsed+=Math.min(100,time-last)
  last=time
  draw()
  if(running && visible)frameId=requestAnimationFrame(render)
}
function sync(){
  cancelAnimationFrame(frameId)
  last=0
  $('#play').classList.toggle('paused',!running)
  $('#play').title=running?'Pause animation':'Play animation'
  $('#play').setAttribute('aria-label',$('#play').title)
  render(0)
}
$('#play').onclick=()=>{running=!running;sync()}
$('#mode').onclick=()=>{
  grid=!grid
  $('#mode').textContent=grid?'3D':'Grid'
  $('#mode').setAttribute('aria-label',grid?'Show 3D view':'Show grid view')
  draw()
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel)
sync()

// Scores from Table 1 of the SDAR2 report. Offsets select the Figure 1 legend.
const models = [
  { name: 'SDAR2-35B-A3B', x: 121 },
  { name: 'Clover Preview', x: 217 },
  { name: 'LLaDA2.2 Flash', x: 344 },
  { name: 'DiffusionGemma', x: 469 },
  { name: 'Qwen3.6 AR', x: 610, version: '3.6' },
  { name: 'Qwen3.5 AR', x: 726, version: '3.5' }
]
const benchmarks = [
  ['Agentic coding', 'SWE-bench Verified', [74.4, 73.6, 40.6, 41.6, 69.8, 65.8]],
  ['Search', 'GAIA', [80.6, 63.1, 68.9, 57.3, 70.9, 66.0]],
  ['Tool use', 'BFCL-v4', [67.9, 66.3, 59.2, 58.2, 63.7, 67.6]],
  ['Personal agents', 'QwenClaw', [51.9, 49.1, 40.0, 34.5, 48.5, 44.5]],
  ['Computational chemistry', 'ChemBench', [68.9, 46.2, 33.8, 34.9, 46.5, 34.1]],
  ['Code generation', 'LiveCodeBench v6', [80.4, 64.1, 41.6, 69.4, 80.2, 68.7]],
  ['Instruction following', 'IFBench', [73.3, 65.3, 31.3, 67.3, 65.0, 71.7]],
  ['Mathematics', 'AIME 2026', [86.3, 83.8, 59.6, 66.7, 91.7, 92.1]]
]
function modelIcon(model) {
  return `<i class="bench-icon" style="background-position: -${model.x}px -408px" aria-hidden="true"></i>`
}
$('.bench-key').innerHTML = models.map(model => `
  <li>${modelIcon(model)}${model.name}</li>`).join('')

const chartGrid = $('.bench-grid')
chartGrid.innerHTML = benchmarks.map(([category, title, scores]) => `
  <div class="bench-plot" role="group" aria-label="${title}">
    <div class="bench-category">${category}</div>
    <h4>${title}</h4>
    <div class="bench-axis" aria-hidden="true">
      ${[100,80,60,40,20,0].map(tick => `<span>${tick}</span>`).join('')}
    </div>
    <div class="bench-columns">
      ${models.map((model, index) => {
        const score = scores[index].toFixed(1)
        return `<button type="button" class="bench-column" aria-label="${title}, ${model.name}, ${score}"
                    style="--score:${score}%;--index:${index}">
          <span class="bench-value">${score}</span>
          <span class="bench-mark">${modelIcon(model)}${model.version || ''}</span>
          <span class="bench-tip" aria-hidden="true">${model.name}<b>${score}</b></span>
        </button>`
      }).join('')}
    </div>
  </div>`).join('')

// Focusing on tap also supports browsers that don't focus buttons on click.
chartGrid.addEventListener('click', event => {
  event.target.closest('button')?.focus({preventScroll:true})
})
chartGrid.addEventListener('keydown', event => {
  if (event.key === 'Escape') event.target.blur()
})
const chartObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    entry.target.classList.add('in-view')
    chartObserver.unobserve(entry.target)
  }
}, {threshold: .2})
chartGrid.querySelectorAll('.bench-plot').forEach(plot => chartObserver.observe(plot))

// Report Table 3. Qwen3.6-35B-A3B with plain autoregressive decoding.
const arRates = {swe: 210.5, bfcl: 219.2, gpqa: 222.1, math: 224.4}

// Report Table 4. Scores and per-case counts use the task evaluation.
// Tokens/pass, decode rates and speedups use the separate batch-size-one timings.
const policies = ['Naive Sequential', 'Balanced', 'Fast']
const workloads = {
  swe: {
    name: 'SWE-bench Verified', metric: 'Resolved',
    timing: 'SDAR2 · 32-issue subset', evaluation: 'All 500 issues',
    summary: 'On the 32 timed issues, Balanced decoded 2.25× as fast as Naive Sequential. Across all 500 issues, it used 41.3% fewer backbone passes per issue. The resolution rate fell from 76.4% to 74.6%.',
    rows: [
      {score: 76.40, output: 44890, passes: 18184, tpf: 2.38, rate: 236.4, speedup: 1.00},
      {score: 74.60, output: 57621, passes: 10666, tpf: 5.32, rate: 530.9, speedup: 2.25},
      {score: 66.60, output: 71887, passes: 11269, tpf: 5.96, rate: 574.4, speedup: 2.43}
    ]
  },
  bfcl: {
    name: 'BFCL-v4', metric: 'Score',
    summary: 'Balanced decoded 1.75× as fast as Naive Sequential on BFCL-v4. Its score fell by 2.21 percentage points, from 67.53% to 65.32%.',
    rows: [
      {score: 67.53, output: 1483, passes: 692, tpf: 2.14, rate: 256.4, speedup: 1.00},
      {score: 65.32, output: 1495, passes: 387, tpf: 3.86, rate: 449.5, speedup: 1.75},
      {score: 62.76, output: 1562, passes: 342, tpf: 4.57, rate: 517.6, speedup: 2.02}
    ]
  },
  gpqa: {
    name: 'GPQA Diamond', metric: 'Accuracy',
    summary: 'On GPQA Diamond, Balanced decoded 1.47× as fast as Naive Sequential and improved accuracy by 2.52 percentage points, from 80.81% to 83.33%.',
    rows: [
      {score: 80.81, output: 18975, passes: 8857, tpf: 2.14, rate: 269.4, speedup: 1.00},
      {score: 83.33, output: 18319, passes: 5449, tpf: 3.36, rate: 395.0, speedup: 1.47},
      {score: 77.27, output: 19872, passes: 5548, tpf: 3.58, rate: 420.6, speedup: 1.56}
    ]
  },
  math: {
    name: 'MATH-500', metric: 'Accuracy',
    summary: 'On MATH-500, Fast reached 697.7 tokens/s at 91.8% accuracy. Balanced reached 658.3 tokens/s at 92.4% accuracy, and Naive Sequential reached 448.5 tokens/s at 95.0% accuracy.',
    rows: [
      {score: 95.00, output: 3214, passes: 865, tpf: 3.71, rate: 448.5, speedup: 1.00},
      {score: 92.40, output: 4159, passes: 680, tpf: 6.12, rate: 658.3, speedup: 1.47},
      {score: 91.80, output: 3663, passes: 565, tpf: 6.48, rate: 697.7, speedup: 1.56}
    ]
  }
}

// Keep a common scale across all four workloads and use the paper's speedups,
// which were computed before rounding the decode rates.
const rateScale = 700
function rateBar(rate) {
  return `<div class="rate"><span class="rate-track" aria-hidden="true" style="--rate:${rate / rateScale * 100}%"></span>${rate.toFixed(1)}</div>`
}
function showWorkload(key) {
  const {name, metric, timing, evaluation, summary, rows} = workloads[key]
  $('#timing-sample').textContent = timing || name
  $('#quality-sample').textContent = evaluation || name
  $('#score-label').textContent = metric
  $('#ar-rate').innerHTML = rateBar(arRates[key])
  $('#timing-rows').innerHTML = rows.map(({rate, speedup, tpf}, i) => `
    <tr>
      <th scope="row">${policies[i]}</th>
      <td>${rateBar(rate)}</td>
      <td>${speedup.toFixed(2)}×</td>
      <td>${tpf.toFixed(2)}</td>
    </tr>`).join('')
  $('#quality-rows').innerHTML = rows.map(({score, output, passes}, i) => `
    <tr>
      <th scope="row">${policies[i]}</th>
      <td>${score.toFixed(2)}%</td>
      <td>${output.toLocaleString('en-US')}</td>
      <td>${passes.toLocaleString('en-US')}</td>
    </tr>`).join('')
  $('#policy-summary').textContent = summary
}
$('.workloads').addEventListener('change', event => showWorkload(event.target.value))
showWorkload($('.workloads input:checked').value)

// Report Table 3. Reuse the SDAR2 measurements above for the same four tasks.
const systems = [
  ['Qwen3.6 AR', Object.keys(workloads).map(key => arRates[key])],
  ['Qwen3.6 + DFlash2', [443.0, 367.6, 507.7, 627.3]],
  ['Qwen3.6 + DSpark', [385.8, 369.5, 477.6, 634.1]],
  ['Clover-35B-A3B', [484.8, 333.9, 476.9, 479.5]],
  ...policies.map((policy, i) => [`SDAR2 (${policy})`, Object.values(workloads).map(task => task.rows[i].rate)])
]
const fastest = systems[0][1].map((_, col) => Math.max(...systems.map(([, rates]) => rates[col])))
$('#system-rows').innerHTML = systems.map(([name, rates]) => `
  <tr>
    <th scope="row">${name}</th>
    ${rates.map((rate, col) => `<td>${rate === fastest[col] ? `<strong>${rate.toFixed(1)}</strong>` : rate.toFixed(1)}</td>`).join('')}
  </tr>`).join('')

const command = $('#command')
const copy = $('#copy')
const copyLabel = $('#copy span')
let resetCopy
copy.onclick=async()=>{
  clearTimeout(resetCopy)
  try{
    await navigator.clipboard.writeText(command.textContent)
    copyLabel.textContent='Copied'
  }catch{
    const range=document.createRange()
    range.selectNodeContents(command)
    const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range)
    copyLabel.textContent='Selected'
  }
  resetCopy=setTimeout(()=>copyLabel.textContent='Copy',2000)
}

highlight()
