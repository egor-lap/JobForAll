// Клиентский экспорт резюме в настоящий PDF-файл (.pdf) с прямой загрузкой,
// без открытия окна печати и без внешних npm-зависимостей.
// Визуально повторяет оформление страницы редактора (.resume-page) на листах A4.

const A4_PT_WIDTH = 595.28
const A4_PT_HEIGHT = 841.89

// Логические размеры страницы A4 (96 DPI) и масштаб рендера (~240 DPI для чёткого текста)
const PAGE_W = 794
const PAGE_H = 1123
const RENDER_SCALE = 2.5

const PAD_X = 64
const PAD_TOP = 58
const PAD_BOTTOM = 56
const CONTENT_W = PAGE_W - PAD_X * 2
const MAX_Y = PAGE_H - PAD_BOTTOM

const FONT_STACK = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"

type ContactIconKind = 'pin' | 'mail' | 'link' | 'none'

interface ContactItem {
  icon: ContactIconKind
  text: string
}

interface PageState {
  canvases: HTMLCanvasElement[]
  ctx: CanvasRenderingContext2D
  y: number
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || 'Резюме'
}

function normalizeInlineText(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function createPage(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(PAGE_W * RENDER_SCALE)
  canvas.height = Math.round(PAGE_H * RENDER_SCALE)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable')
  }

  ctx.scale(RENDER_SCALE, RENDER_SCALE)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, PAGE_W, PAGE_H)
  ctx.textBaseline = 'alphabetic'
  return { canvas, ctx }
}

function ensureSpace(state: PageState, neededHeight: number) {
  if (state.y + neededHeight > MAX_Y && state.y > PAD_TOP + 4) {
    const next = createPage()
    state.canvases.push(next.canvas)
    state.ctx = next.ctx
    state.y = PAD_TOP
  }
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number
) {
  if (!tracking) {
    ctx.fillText(text, x, y)
    return
  }
  let cursor = x
  for (const ch of text) {
    ctx.fillText(ch, cursor, y)
    cursor += ctx.measureText(ch).width + tracking
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const normalized = normalizeInlineText(text)
  if (!normalized) return []

  const words = normalized.split(' ')
  const lines: string[] = []
  let current = ''

  const pushOversizedWord = (word: string) => {
    let chunk = ''
    for (const ch of word) {
      if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
        lines.push(chunk)
        chunk = ch
      } else {
        chunk += ch
      }
    }
    if (chunk) current = chunk
  }

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) {
        lines.push(current)
        current = ''
      }
      if (ctx.measureText(word).width <= maxWidth) {
        current = word
      } else {
        pushOversizedWord(word)
      }
    }
  }

  if (current) lines.push(current)
  return lines
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function drawContactIcon(ctx: CanvasRenderingContext2D, kind: ContactIconKind, x: number, topY: number) {
  if (kind === 'none') return
  ctx.save()
  ctx.strokeStyle = '#9fa7b8'
  ctx.lineWidth = 1.15
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const s = 11 / 24
  ctx.translate(x, topY)
  ctx.scale(s, s)

  if (kind === 'pin') {
    ctx.beginPath()
    ctx.arc(12, 10, 7, Math.PI, 0, false)
    ctx.bezierCurveTo(19, 15, 12, 21, 12, 21)
    ctx.bezierCurveTo(12, 21, 5, 15, 5, 10)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(12, 10, 2.2, 0, Math.PI * 2)
    ctx.stroke()
  } else if (kind === 'mail') {
    drawRoundedRect(ctx, 3, 5, 18, 14, 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(3.5, 6.5)
    ctx.lineTo(12, 13)
    ctx.lineTo(20.5, 6.5)
    ctx.stroke()
  } else if (kind === 'link') {
    ctx.beginPath()
    ctx.moveTo(10, 14)
    ctx.lineTo(14, 10)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(9, 16.5)
    ctx.lineTo(7.5, 18)
    ctx.arc(6.5, 17, 3.6, Math.PI * 0.25, Math.PI * 1.25, false)
    ctx.lineTo(10, 10.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(15, 7.5)
    ctx.lineTo(16.5, 6)
    ctx.arc(17.5, 7, 3.6, -Math.PI * 0.75, Math.PI * 0.25, false)
    ctx.lineTo(14, 13.5)
    ctx.stroke()
  }

  ctx.restore()
}

function detectContactIcon(el: Element, index: number): ContactIconKind {
  const html = el.innerHTML
  if (!el.querySelector('svg')) return 'none'
  if (html.includes('M19 10')) return 'pin'
  if (html.includes('m3 6')) return 'mail'
  if (html.includes('m10 13')) return 'link'
  return index === 0 ? 'pin' : index === 1 ? 'mail' : 'link'
}

function drawParagraphLines(
  state: PageState,
  text: string,
  options: {
    x?: number
    maxWidth?: number
    fontSize?: number
    fontWeight?: number
    color?: string
    lineHeight?: number
    marginBottom?: number
    bullet?: boolean
  } = {}
) {
  const x = options.x ?? PAD_X
  const fontSize = options.fontSize ?? 12.5
  const fontWeight = options.fontWeight ?? 400
  const color = options.color ?? '#66616f'
  const lineHeight = options.lineHeight ?? Math.round(fontSize * 1.72)
  const marginBottom = options.marginBottom ?? 6
  const bulletIndent = options.bullet ? 16 : 0
  const maxWidth = (options.maxWidth ?? CONTENT_W) - bulletIndent

  setFont(state.ctx, fontWeight, fontSize)
  const lines = wrapText(state.ctx, text, maxWidth)
  if (lines.length === 0) return

  lines.forEach((line, idx) => {
    ensureSpace(state, lineHeight)
    setFont(state.ctx, fontWeight, fontSize)

    const baselineY = state.y + fontSize
    if (options.bullet && idx === 0) {
      state.ctx.fillStyle = '#a6aebb'
      state.ctx.beginPath()
      state.ctx.arc(x + 5, baselineY - fontSize * 0.34, 2.1, 0, Math.PI * 2)
      state.ctx.fill()
    }

    state.ctx.fillStyle = color
    state.ctx.fillText(line, x + bulletIndent, baselineY)
    state.y += lineHeight
  })

  state.y += marginBottom
}

function renderPersonBlock(state: PageState, el: Element) {
  const h2 = el.querySelector('h2, h1')
  const nameText = normalizeInlineText(h2?.textContent ?? '')
  const subtitleEl = el.querySelector('p')
  const subtitleText = normalizeInlineText(subtitleEl?.textContent ?? '')

  if (nameText) {
    setFont(state.ctx, 700, 29)
    const lines = wrapText(state.ctx, nameText, CONTENT_W)
    for (const line of lines) {
      ensureSpace(state, 36)
      setFont(state.ctx, 700, 29)
      state.ctx.fillStyle = '#342e3d'
      state.ctx.fillText(line, PAD_X, state.y + 27)
      state.y += 35
    }
  }

  if (subtitleText) {
    state.y += 3
    drawParagraphLines(state, subtitleText, {
      fontSize: 15,
      fontWeight: 400,
      color: '#8d819e',
      lineHeight: 22,
      marginBottom: 4,
    })
  }
}

function renderContactsBlock(state: PageState, el: Element) {
  const spans = Array.from(el.children).filter(child => child.tagName === 'SPAN')
  const items: ContactItem[] = spans
    .map((span, idx) => ({
      icon: detectContactIcon(span, idx),
      text: normalizeInlineText(span.textContent ?? ''),
    }))
    .filter(item => Boolean(item.text))

  if (items.length === 0) {
    const fallback = normalizeInlineText(el.textContent ?? '')
    if (!fallback) return
    items.push({ icon: 'none', text: fallback })
  }

  state.y += 12
  const fontSize = 10.5
  const rowHeight = 18
  const itemGap = 18
  const iconWidth = 15

  setFont(state.ctx, 400, fontSize)
  let cursorX = PAD_X
  ensureSpace(state, rowHeight + 24)

  for (const item of items) {
    setFont(state.ctx, 400, fontSize)
    const textW = state.ctx.measureText(item.text).width
    const totalW = (item.icon !== 'none' ? iconWidth : 0) + textW

    if (cursorX > PAD_X && cursorX + totalW > PAD_X + CONTENT_W) {
      state.y += rowHeight
      ensureSpace(state, rowHeight + 20)
      cursorX = PAD_X
    }

    if (item.icon !== 'none') {
      drawContactIcon(state.ctx, item.icon, cursorX, state.y + 1)
    }

    setFont(state.ctx, 400, fontSize)
    state.ctx.fillStyle = '#7c7585'
    state.ctx.fillText(item.text, cursorX + (item.icon !== 'none' ? iconWidth : 0), state.y + fontSize)
    cursorX += totalW + itemGap
  }

  state.y += rowHeight + 14
  state.ctx.strokeStyle = '#eeeaf3'
  state.ctx.lineWidth = 1
  state.ctx.beginPath()
  state.ctx.moveTo(PAD_X, state.y)
  state.ctx.lineTo(PAD_X + CONTENT_W, state.y)
  state.ctx.stroke()
  state.y += 4
}

function renderSectionHeading(state: PageState, text: string) {
  const clean = normalizeInlineText(text).toUpperCase()
  if (!clean) return
  // Оставляем запас снизу, чтобы заголовок раздела не оказался оторванным внизу страницы
  ensureSpace(state, 52)
  setFont(state.ctx, 600, 10.5)
  state.ctx.fillStyle = '#8a7f96'
  drawTrackedText(state.ctx, clean, PAD_X, state.y + 11, 1.45)
  state.y += 22
}

function renderJobHeading(state: PageState, el: Element) {
  const isSecond = el.classList.contains('second-job')
  if (isSecond) state.y += 14

  const titleEl = el.querySelector('h4, h3, strong')
  const dateEl = el.querySelector('span')
  const titleText = normalizeInlineText(titleEl?.textContent ?? el.textContent ?? '')
  const dateText = dateEl ? normalizeInlineText(dateEl.textContent ?? '') : ''

  if (!titleText && !dateText) return

  ensureSpace(state, 44)

  setFont(state.ctx, 400, 10.5)
  const dateW = dateText ? state.ctx.measureText(dateText).width : 0
  const maxTitleW = dateText ? Math.max(220, CONTENT_W - dateW - 18) : CONTENT_W

  setFont(state.ctx, 600, 13.5)
  const titleLines = wrapText(state.ctx, titleText, maxTitleW)

  titleLines.forEach((line, idx) => {
    ensureSpace(state, 20)
    setFont(state.ctx, 600, 13.5)
    state.ctx.fillStyle = '#4b4255'
    const baseline = state.y + 13.5
    state.ctx.fillText(line, PAD_X, baseline)

    if (idx === 0 && dateText) {
      setFont(state.ctx, 400, 10.5)
      state.ctx.fillStyle = '#8f8799'
      state.ctx.fillText(dateText, PAD_X + CONTENT_W - dateW, baseline)
    }
    state.y += 19
  })

  state.y += 2
}

function renderJobCompany(state: PageState, el: Element) {
  const metaSpan = el.querySelector('span')
  const metaText = metaSpan ? normalizeInlineText(metaSpan.textContent ?? '') : ''

  let mainText = ''
  for (const node of Array.from(el.childNodes)) {
    if (node === metaSpan) continue
    mainText += node.textContent ?? ''
  }
  mainText = normalizeInlineText(mainText)

  if (!mainText && !metaText) return

  ensureSpace(state, 22)
  const baseline = state.y + 11.5
  let cursorX = PAD_X

  if (mainText) {
    setFont(state.ctx, 500, 11.5)
    state.ctx.fillStyle = '#786a82'
    state.ctx.fillText(mainText, cursorX, baseline)
    cursorX += state.ctx.measureText(mainText).width + 6
  }

  if (metaText) {
    setFont(state.ctx, 400, 10.5)
    state.ctx.fillStyle = '#92899c'
    const remaining = PAD_X + CONTENT_W - cursorX
    if (state.ctx.measureText(metaText).width <= remaining) {
      state.ctx.fillText(metaText, cursorX, baseline)
    } else {
      state.y += 17
      drawParagraphLines(state, metaText, {
        fontSize: 10.5,
        color: '#92899c',
        lineHeight: 16,
        marginBottom: 4,
      })
      return
    }
  }

  state.y += 20
}

function renderSkillList(state: PageState, el: Element) {
  const skills = Array.from(el.children)
    .map(child => normalizeInlineText(child.textContent ?? ''))
    .filter(Boolean)

  if (skills.length === 0) return

  const fontSize = 10.5
  const padX = 10
  const chipH = 23
  const gapX = 7
  const gapY = 7

  let cursorX = PAD_X
  ensureSpace(state, chipH + 6)

  for (const skill of skills) {
    setFont(state.ctx, 500, fontSize)
    const textW = state.ctx.measureText(skill).width
    const chipW = Math.min(CONTENT_W, textW + padX * 2)

    if (cursorX > PAD_X && cursorX + chipW > PAD_X + CONTENT_W) {
      state.y += chipH + gapY
      ensureSpace(state, chipH + 6)
      cursorX = PAD_X
    }

    drawRoundedRect(state.ctx, cursorX, state.y, chipW, chipH, 4)
    state.ctx.fillStyle = '#faf8fc'
    state.ctx.fill()
    state.ctx.strokeStyle = '#e6dfef'
    state.ctx.lineWidth = 1
    state.ctx.stroke()

    setFont(state.ctx, 500, fontSize)
    state.ctx.fillStyle = '#6f6280'
    state.ctx.fillText(skill, cursorX + padX, state.y + 15)

    cursorX += chipW + gapX
  }

  state.y += chipH + 8
}

function renderList(state: PageState, el: Element) {
  state.y += 3
  const items = Array.from(el.children).filter(child => child.tagName === 'LI')
  for (const li of items) {
    const text = normalizeInlineText(li.textContent ?? '')
    if (!text) continue
    drawParagraphLines(state, text, {
      fontSize: 12.5,
      fontWeight: 400,
      color: '#66616f',
      lineHeight: 21,
      marginBottom: 4,
      bullet: true,
    })
  }
  state.y += 2
}

function hasBlockChildren(el: Element): boolean {
  const blockTags = new Set(['DIV', 'P', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'SECTION', 'ARTICLE'])
  return Array.from(el.children).some(child => blockTags.has(child.tagName))
}

function renderNode(state: PageState, node: Node, inEducation = false) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = normalizeInlineText(node.textContent ?? '')
    if (text) {
      drawParagraphLines(state, text, {
        fontSize: inEducation ? 11.5 : 12.5,
        color: inEducation ? '#7e7689' : '#66616f',
        lineHeight: inEducation ? 19 : 21,
        marginBottom: 6,
      })
    }
    return
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return
  const el = node as Element
  const tag = el.tagName

  if (el.classList.contains('resume-person')) {
    renderPersonBlock(state, el)
    return
  }
  if (el.classList.contains('resume-contacts')) {
    renderContactsBlock(state, el)
    return
  }
  if (el.classList.contains('job-heading')) {
    renderJobHeading(state, el)
    return
  }
  if (el.classList.contains('job-company')) {
    renderJobCompany(state, el)
    return
  }
  if (el.classList.contains('resume-skill-list')) {
    renderSkillList(state, el)
    return
  }
  if (el.classList.contains('resume-section')) {
    const isEdu = el.classList.contains('education')
    if (state.y > PAD_TOP + 6) state.y += 16
    for (const child of Array.from(el.childNodes)) {
      renderNode(state, child, isEdu)
    }
    return
  }

  if (tag === 'H3') {
    renderSectionHeading(state, el.textContent ?? '')
    return
  }
  if (tag === 'H1' || tag === 'H2') {
    const txt = normalizeInlineText(el.textContent ?? '')
    if (txt) {
      drawParagraphLines(state, txt, {
        fontSize: 22,
        fontWeight: 700,
        color: '#342e3d',
        lineHeight: 28,
        marginBottom: 6,
      })
    }
    return
  }
  if (tag === 'H4') {
    const txt = normalizeInlineText(el.textContent ?? '')
    if (txt) {
      drawParagraphLines(state, txt, {
        fontSize: 13.5,
        fontWeight: 600,
        color: '#4b4255',
        lineHeight: 20,
        marginBottom: 4,
      })
    }
    return
  }
  if (tag === 'UL' || tag === 'OL') {
    renderList(state, el)
    return
  }
  if (tag === 'BR') {
    state.y += 8
    return
  }

  if (hasBlockChildren(el)) {
    for (const child of Array.from(el.childNodes)) {
      renderNode(state, child, inEducation)
    }
    return
  }

  const text = normalizeInlineText(el.textContent ?? '')
  if (text) {
    drawParagraphLines(state, text, {
      fontSize: inEducation ? 11.5 : 12.5,
      color: inEducation ? '#7e7689' : '#66616f',
      lineHeight: inEducation ? 19 : 21,
      marginBottom: 6,
    })
  }
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',')
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

interface JpegPage {
  bytes: Uint8Array
  width: number
  height: number
}

// Сборка валидного многостраничного PDF 1.4 из JPEG-страниц (RFC / ISO 32000-1)
function buildPdfFromJpegPages(pages: JpegPage[]): ArrayBuffer {
  const encoder = new TextEncoder()
  const chunks: Uint8Array[] = []
  let byteOffset = 0

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes)
    byteOffset += bytes.length
  }
  const pushAscii = (str: string) => {
    pushBytes(encoder.encode(str))
  }

  // Заголовок PDF + бинарный маркер (4 байта > 127 по спецификации PDF 1.4)
  pushAscii('%PDF-1.4\n%')
  pushBytes(new Uint8Array([0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  const totalObjects = 2 + pages.length * 3
  const offsets: number[] = new Array(totalObjects + 1).fill(0)

  // Объект 1: Catalog
  offsets[1] = byteOffset
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // Объект 2: Pages
  const kidsRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ')
  offsets[2] = byteOffset
  pushAscii(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pages.length} >>\nendobj\n`)

  // Для каждой страницы: Page, Content stream, Image XObject
  const pageWStr = A4_PT_WIDTH.toFixed(2)
  const pageHStr = A4_PT_HEIGHT.toFixed(2)

  pages.forEach((page, idx) => {
    const pageObjId = 3 + idx * 3
    const contentObjId = pageObjId + 1
    const imageObjId = pageObjId + 2

    offsets[pageObjId] = byteOffset
    pushAscii(
      `${pageObjId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWStr} ${pageHStr}] ` +
        `/Resources << /XObject << /Im0 ${imageObjId} 0 R >> >> ` +
        `/Contents ${contentObjId} 0 R >>\nendobj\n`
    )

    const drawCmd = `q\n${pageWStr} 0 0 ${pageHStr} 0 0 cm\n/Im0 Do\nQ\n`
    const drawBytes = encoder.encode(drawCmd)
    offsets[contentObjId] = byteOffset
    pushAscii(`${contentObjId} 0 obj\n<< /Length ${drawBytes.length} >>\nstream\n`)
    pushBytes(drawBytes)
    pushAscii('endstream\nendobj\n')

    offsets[imageObjId] = byteOffset
    pushAscii(
      `${imageObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\n` +
        `stream\n`
    )
    pushBytes(page.bytes)
    pushAscii('\nendstream\nendobj\n')
  })

  // Таблица перекрёстных ссылок (xref)
  const xrefOffset = byteOffset
  pushAscii(`xref\n0 ${totalObjects + 1}\n`)
  pushAscii('0000000000 65535 f \n')
  for (let id = 1; id <= totalObjects; id++) {
    pushAscii(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`)
  }

  pushAscii(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`
  )

  const buffer = new ArrayBuffer(byteOffset)
  const output = new Uint8Array(buffer)
  let pos = 0
  for (const chunk of chunks) {
    output.set(chunk, pos)
    pos += chunk.length
  }
  return buffer
}

export async function exportResumeToPdf(sourceRoot: HTMLElement | null, fallbackHtml: string, rawTitle: string): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise(resolve => window.setTimeout(resolve, 600)),
      ])
    } catch {
      // Продолжаем с доступными системными шрифтами
    }
  }

  let container: HTMLElement
  if (sourceRoot) {
    container = sourceRoot
  } else {
    container = document.createElement('div')
    container.innerHTML = fallbackHtml
  }

  const first = createPage()
  const state: PageState = {
    canvases: [first.canvas],
    ctx: first.ctx,
    y: PAD_TOP,
  }

  for (const child of Array.from(container.childNodes)) {
    renderNode(state, child, false)
  }

  const jpegPages: JpegPage[] = state.canvases.map(canvas => ({
    bytes: dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.93)),
    width: canvas.width,
    height: canvas.height,
  }))

  const pdfBuffer = buildPdfFromJpegPages(jpegPages)
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)

  const fileName = `${sanitizeFileName(rawTitle)}.pdf`
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}
