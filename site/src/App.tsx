import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { analyzeResume, type AnalysisResult, type Recommendation } from './analyzer'
import { exportResumeToPdf } from './pdfExport'

type IconName =
  | 'grid' | 'file' | 'briefcase' | 'spark' | 'chevron' | 'plus' | 'arrow'
  | 'check' | 'download' | 'more' | 'link' | 'mail' | 'pin' | 'help'
  | 'settings' | 'close' | 'external' | 'clock' | 'bolt' | 'trash' | 'edit'

function Icon({ name, size = 18, className = '' }: { name: IconName; size?: number; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    file: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" /><path d="M14 3v6h6M8 13h8M8 17h6" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3M3 12a22 22 0 0 0 18 0M12 11v4" /></>,
    spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" /><path d="m20 2 .6 1.4L22 4l-1.4.6L20 6l-.6-1.4L18 4l1.4-.6Z" /></>,
    chevron: <path d="m9 5 7 7-7 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    download: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    link: <><path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9)" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1-1.5 3M12 17h.01" /></>,
    settings: <><path d="m10 3-.7 2.4-2.3 1L4.5 6 3 8.5l1.6 1.9v3.2L3 15.5 4.5 18l2.5-.4 2.3 1L10 21h4l.7-2.4 2.3-1 2.5.4 1.5-2.5-1.6-1.9v-3.2L21 8.5 19.5 6l-2.5.4-2.3-1L14 3Z" /><circle cx="12" cy="12" r="3" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    external: <><path d="M14 3h7v7m0-7L10 14M10 3H4v17h17v-6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7Z" />,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4h6v3" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

interface ResumeDocument {
  id: string
  title: string
  candidateName: string
  html: string
  isPreset?: boolean
  updatedAt: string
}

interface VacancyDocument {
  id: string
  title: string
  company: string
  text: string
  isPreset?: boolean
  updatedAt: string
}

const STORAGE_RESUMES_KEY = 'job_for_all_resumes_v1'
const STORAGE_ACTIVE_RESUME_ID_KEY = 'job_for_all_active_resume_v1'
const STORAGE_VACANCIES_KEY = 'job_for_all_vacancies_v1'
const STORAGE_ACTIVE_VACANCY_ID_KEY = 'job_for_all_active_vacancy_v1'

const PIN_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"></path><circle cx="12" cy="10" r="2"></circle></svg>'
const MAIL_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 6 9 7 9-7"></path></svg>'
const LINK_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9)"></path></svg>'

const PRESET_RESUME_HTML = `
<div class="resume-person">
  <h2>Александр Морозов</h2>
  <p>Product Designer</p>
</div>
<div class="resume-contacts">
  <span>${PIN_SVG}Москва, Россия</span>
  <span>${MAIL_SVG}alex.morozov@gmail.com</span>
  <span>${LINK_SVG}behance.net/alexmorozov</span>
</div>
<div class="resume-section">
  <h3>О СЕБЕ</h3>
  <p>Продуктовый дизайнер с опытом более 4 лет. Проектирую понятные интерфейсы для веба и мобильных приложений. Превращаю сложные задачи бизнеса в простые и удобные пользовательские решения.</p>
</div>
<div class="resume-section experience">
  <h3>ОПЫТ РАБОТЫ</h3>
  <div class="job-heading"><h4>Product Designer</h4><span>Июнь 2022 — настоящее время</span></div>
  <div class="job-company">Точка <span>· Финтех, B2B SaaS</span></div>
  <ul>
    <li>Проектировал интерфейсы личного кабинета для малого и среднего бизнеса.</li>
    <li>Проводил <mark>UX-исследования</mark>: глубинные интервью, юзабилити-тестирования и анализ пользовательских сценариев.</li>
    <li>Создавал интерактивные <mark>прототипы</mark> и UI-макеты в <mark>Figma</mark>, сопровождал реализацию с командой разработки.</li>
    <li>Участвовал в развитии компонентной библиотеки продукта.</li>
  </ul>
  <div class="job-heading second-job"><h4>UI/UX Designer</h4><span>Август 2020 — Май 2022</span></div>
  <div class="job-company">Digital Bureau <span>· Дизайн-студия</span></div>
  <ul>
    <li>Разрабатывал веб-сайты и мобильные приложения для клиентов из e-commerce и EdTech.</li>
    <li>Создавал <mark>user flow</mark>, вайрфреймы и визуальные концепции.</li>
    <li>Презентовал решения клиентам и работал с обратной связью.</li>
  </ul>
</div>
<div class="resume-section">
  <h3>НАВЫКИ</h3>
  <div class="resume-skill-list">
    <span>Figma</span><span>UI Design</span><span>UX Research</span><span>Прототипирование</span><span>User Flow</span><span>Auto Layout</span><span>Adobe Photoshop</span><span>HTML / CSS</span>
  </div>
</div>
<div class="resume-section education">
  <h3>ОБРАЗОВАНИЕ</h3>
  <div class="job-heading"><h4>НИУ «Высшая школа экономики»</h4><span>2016 — 2020</span></div>
  <p>Бакалавриат · Дизайн и визуальные коммуникации</p>
</div>`.trim()

const DEFAULT_VACANCY_TEXT =
  'Ищем Product Designer с опытом от 3 лет. Важно: Figma, UX Research, прототипирование, UI Design, дизайн-системы, A/B-тестирование и продуктовая аналитика.'

function createPresetResume(): ResumeDocument {
  return {
    id: 'preset-product-designer',
    title: 'Product Designer',
    candidateName: 'Александр Морозов',
    html: PRESET_RESUME_HTML,
    isPreset: true,
    updatedAt: 'сегодня',
  }
}

function createPresetVacancy(): VacancyDocument {
  return {
    id: 'preset-vacancy-product-designer',
    title: 'Product Designer',
    company: 'Яндекс',
    text: DEFAULT_VACANCY_TEXT,
    isPreset: true,
    updatedAt: 'сегодня',
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function createTemplateResumeHtml(candidateName: string, roleTitle: string): string {
  const safeName = escapeHtml(candidateName.trim() || 'Имя Фамилия')
  const safeRole = escapeHtml(roleTitle.trim() || 'Желаемая должность')
  return `
<div class="resume-person">
  <h2>${safeName}</h2>
  <p>${safeRole}</p>
</div>
<div class="resume-contacts">
  <span>${PIN_SVG}Город</span>
  <span>${MAIL_SVG}email@example.com</span>
  <span>${LINK_SVG}github.com/username</span>
</div>
<div class="resume-section">
  <h3>О СЕБЕ</h3>
  <p>Коротко опишите ваш профиль, ключевые технологии и какие задачи вы умеете решать.</p>
</div>
<div class="resume-section experience">
  <h3>ОПЫТ И ПРОЕКТЫ</h3>
  <div class="job-heading"><h4>${safeRole}</h4><span>2025 — настоящее время</span></div>
  <div class="job-company">Компания или учебный проект <span>· Краткий контекст</span></div>
  <ul>
    <li>Опишите конкретную задачу, инструменты и полученный результат с цифрами.</li>
    <li>Укажите ваш личный вклад в разработку, анализ или исследование.</li>
  </ul>
</div>
<div class="resume-section">
  <h3>НАВЫКИ</h3>
  <div class="resume-skill-list">
    <span>Ключевой навык 1</span><span>Ключевой навык 2</span><span>Ключевой навык 3</span>
  </div>
</div>
<div class="resume-section education">
  <h3>ОБРАЗОВАНИЕ</h3>
  <div class="job-heading"><h4>Университет</h4><span>2023 — 2027</span></div>
  <p>Бакалавриат · Направление подготовки</p>
</div>`.trim()
}

function convertPlainTextToResumeHtml(candidateName: string, roleTitle: string, rawText: string): string {
  const safeName = escapeHtml(candidateName.trim() || 'Имя Фамилия')
  const safeRole = escapeHtml(roleTitle.trim() || 'Желаемая должность')
  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return createTemplateResumeHtml(candidateName, roleTitle)
  }

  const sectionHeaders = /^(о себе|профиль|summary|опыт работы|опыт|проекты|experience|навыки|стек|технологии|skills|образование|education)\b/i
  const blocks: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      blocks.push('</ul>')
      inList = false
    }
  }

  for (const line of lines) {
    if (sectionHeaders.test(line) && line.length <= 40) {
      closeList()
      blocks.push(`</div><div class="resume-section"><h3>${escapeHtml(line.toUpperCase())}</h3>`)
    } else if (/^[-•*]\s+/.test(line)) {
      if (!inList) {
        blocks.push('<ul>')
        inList = true
      }
      blocks.push(`<li>${escapeHtml(line.replace(/^[-•*]\s+/, ''))}</li>`)
    } else {
      closeList()
      blocks.push(`<p>${escapeHtml(line)}</p>`)
    }
  }
  closeList()

  return `
<div class="resume-person">
  <h2>${safeName}</h2>
  <p>${safeRole}</p>
</div>
<div class="resume-section experience">
  ${blocks.join('\n')}
</div>`.trim()
}

function htmlToPlainText(html: string): string {
  if (typeof document === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  }
  const box = document.createElement('div')
  box.innerHTML = html
  return (box.innerText || box.textContent || '').trim()
}

function extractNameFromHtml(html: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const box = document.createElement('div')
  box.innerHTML = html
  const heading = box.querySelector('.resume-person h2')?.textContent?.trim()
  return heading || fallback
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Р'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function formatNowLabel(): string {
  try {
    return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return 'только что'
  }
}

function loadSavedResumes(): ResumeDocument[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_RESUMES_KEY)
    if (!raw) return [createPresetResume()]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) return [createPresetResume()]

    const valid: ResumeDocument[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const rec = item as Record<string, unknown>
      if (typeof rec.id !== 'string' || typeof rec.html !== 'string') continue
      const title =
        typeof rec.title === 'string' && rec.title.trim()
          ? rec.title
          : typeof rec.vacancy === 'string' && rec.vacancy.trim()
            ? rec.vacancy
            : 'Резюме'
      valid.push({
        id: rec.id,
        title,
        candidateName: typeof rec.candidateName === 'string' && rec.candidateName.trim() ? rec.candidateName : 'Имя Фамилия',
        html: rec.html,
        isPreset: Boolean(rec.isPreset),
        updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : 'сегодня',
      })
    }
    return valid.length > 0 ? valid : [createPresetResume()]
  } catch {
    return [createPresetResume()]
  }
}

function loadSavedVacancies(): VacancyDocument[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_VACANCIES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter(
          (item): item is VacancyDocument =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as VacancyDocument).id === 'string' &&
                typeof (item as VacancyDocument).title === 'string' &&
                typeof (item as VacancyDocument).text === 'string'
            )
        )
        if (valid.length > 0) return valid
      }
    }

    // Мягкая миграция: если ранее пользователь сохранял вакансии внутри старого формата резюме, переносим их
    const migrated: VacancyDocument[] = [createPresetVacancy()]
    const legacyRaw = window.localStorage.getItem(STORAGE_RESUMES_KEY)
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as unknown
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item || typeof item !== 'object') continue
          const rec = item as Record<string, unknown>
          const legacyText = typeof rec.vacancyText === 'string' ? rec.vacancyText.trim() : ''
          const legacyTitle = typeof rec.vacancy === 'string' ? rec.vacancy.trim() : ''
          const legacyCompany = typeof rec.company === 'string' ? rec.company.trim() : ''
          if (!legacyText || legacyText === DEFAULT_VACANCY_TEXT) continue
          if (migrated.some(v => v.text === legacyText)) continue
          migrated.unshift({
            id: `vacancy-migrated-${String(rec.id ?? Date.now())}`,
            title: legacyTitle || 'Сохранённая вакансия',
            company: legacyCompany || 'Компания',
            text: legacyText,
            isPreset: false,
            updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : 'сегодня',
          })
        }
      }
    }
    return migrated
  } catch {
    return [createPresetVacancy()]
  }
}

function loadSavedId(storageKey: string, items: Array<{ id: string }>): string {
  try {
    const savedId = window.localStorage.getItem(storageKey)
    if (savedId && items.some(item => item.id === savedId)) return savedId
  } catch {
    // ignore storage errors
  }
  return items[0].id
}

export default function App() {
  const [resumes, setResumes] = useState<ResumeDocument[]>(() => loadSavedResumes())
  const [activeResumeId, setActiveResumeId] = useState<string>(() =>
    loadSavedId(STORAGE_ACTIVE_RESUME_ID_KEY, loadSavedResumes())
  )

  const [vacancies, setVacancies] = useState<VacancyDocument[]>(() => loadSavedVacancies())
  const [activeVacancyId, setActiveVacancyId] = useState<string>(() =>
    loadSavedId(STORAGE_ACTIVE_VACANCY_ID_KEY, loadSavedVacancies())
  )

  const activeResume = useMemo(
    () => resumes.find(r => r.id === activeResumeId) ?? resumes[0],
    [resumes, activeResumeId]
  )

  const activeVacancy = useMemo(
    () => vacancies.find(v => v.id === activeVacancyId) ?? vacancies[0],
    [vacancies, activeVacancyId]
  )

  const [tab, setTab] = useState('resume')
  const [busy, setBusy] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState<'vacancies' | 'resumes' | 'help' | null>(null)
  const [highlight, setHighlight] = useState(true)
  const [menu, setMenu] = useState(false)

  // Форма создания нового резюме внутри «Мои резюме»
  const [creatingResume, setCreatingResume] = useState(false)
  const [newResumeTitle, setNewResumeTitle] = useState('')
  const [newResumeName, setNewResumeName] = useState('')
  const [newResumeMode, setNewResumeMode] = useState<'template' | 'paste'>('template')
  const [newResumePastedText, setNewResumePastedText] = useState('')

  // Режим окна «Вакансии»: список / создание новой / редактирование выбранной
  const [vacancyModalView, setVacancyModalView] = useState<'list' | 'create' | 'edit'>('list')
  const [editingVacancyId, setEditingVacancyId] = useState<string | null>(null)
  const [vacancyFormTitle, setVacancyFormTitle] = useState('')
  const [vacancyFormCompany, setVacancyFormCompany] = useState('')
  const [vacancyFormText, setVacancyFormText] = useState('')

  const editor = useRef<HTMLDivElement>(null)
  const resumePanel = useRef<HTMLElement>(null)
  const vacancyPanel = useRef<HTMLElement>(null)
  const noticeTimer = useRef<number | null>(null)
  const analyzeTimer = useRef<number | null>(null)

  const [analysis, setAnalysis] = useState<AnalysisResult>(() =>
    analyzeResume(htmlToPlainText(activeResume.html), activeVacancy.text)
  )
  const [lastCheckedScore, setLastCheckedScore] = useState<number | null>(null)
  const [checkedDelta, setCheckedDelta] = useState(0)
  const [hasUncheckedEdits, setHasUncheckedEdits] = useState(false)

  // Автосохранение резюме и вакансий в localStorage браузера
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RESUMES_KEY, JSON.stringify(resumes))
      window.localStorage.setItem(STORAGE_ACTIVE_RESUME_ID_KEY, activeResume.id)
    } catch {
      // Игнорируем ошибку, если хранилище переполнено или недоступно
    }
  }, [resumes, activeResume.id])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VACANCIES_KEY, JSON.stringify(vacancies))
      window.localStorage.setItem(STORAGE_ACTIVE_VACANCY_ID_KEY, activeVacancy.id)
    } catch {
      // Игнорируем ошибку, если хранилище переполнено или недоступно
    }
  }, [vacancies, activeVacancy.id])

  const dismissNotice = useCallback(() => {
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current)
      noticeTimer.current = null
    }
    setNotice('')
  }, [])

  const notify = useCallback((message: string) => {
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current)
    }
    setNotice(message)
    noticeTimer.current = window.setTimeout(() => {
      noticeTimer.current = null
      setNotice('')
    }, 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current)
      if (analyzeTimer.current !== null) window.clearTimeout(analyzeTimer.current)
    }
  }, [])

  const updateActiveResume = useCallback(
    (patch: Partial<ResumeDocument>) => {
      setResumes(prev => prev.map(r => (r.id === activeResume.id ? { ...r, ...patch } : r)))
    },
    [activeResume.id]
  )

  const updateActiveVacancy = useCallback(
    (patch: Partial<VacancyDocument>) => {
      setVacancies(prev => prev.map(v => (v.id === activeVacancy.id ? { ...v, ...patch } : v)))
    },
    [activeVacancy.id]
  )

  const recalculate = useCallback(
    (customVacancyText?: string) => {
      const resumeText = editor.current?.innerText ?? htmlToPlainText(activeResume.html)
      const result = analyzeResume(resumeText, customVacancyText ?? activeVacancy.text)
      setAnalysis(result)
      setLastCheckedScore(prev => (prev === null ? result.overallScore : prev))
      return result
    },
    [activeResume.html, activeVacancy.text]
  )

  // Синхронизируем DOM редактора только при переключении активного резюме
  useEffect(() => {
    if (editor.current) {
      editor.current.innerHTML = activeResume.html
    }
    const result = analyzeResume(htmlToPlainText(activeResume.html), activeVacancy.text)
    setAnalysis(result)
    setLastCheckedScore(result.overallScore)
    setCheckedDelta(0)
    setHasUncheckedEdits(false)
  }, [activeResume.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Пересчёт при смене или редактировании активной вакансии
  useEffect(() => {
    recalculate(activeVacancy.text)
  }, [activeVacancy.id, activeVacancy.text, recalculate])

  function syncEditorToStore() {
    const root = editor.current
    if (!root) return
    const nextHtml = root.innerHTML
    const nextName = extractNameFromHtml(nextHtml, activeResume.candidateName)
    updateActiveResume({
      html: nextHtml,
      candidateName: nextName,
      updatedAt: formatNowLabel(),
    })
  }

  function closeModal() {
    setModal(null)
    setCreatingResume(false)
    setVacancyModalView('list')
    setEditingVacancyId(null)
  }

  function openResumesModal() {
    setCreatingResume(false)
    setModal('resumes')
  }

  function openVacanciesModal(initialView: 'list' | 'create' = 'list') {
    setVacancyModalView(initialView)
    setEditingVacancyId(null)
    if (initialView === 'create') {
      setVacancyFormTitle('')
      setVacancyFormCompany('')
      setVacancyFormText('')
    }
    setModal('vacancies')
  }

  function startEditVacancy(item: VacancyDocument) {
    setEditingVacancyId(item.id)
    setVacancyFormTitle(item.title)
    setVacancyFormCompany(item.company)
    setVacancyFormText(item.text)
    setVacancyModalView('edit')
  }

  function selectTab(next: string) {
    setTab(next)
    const panel = next === 'vacancy' ? vacancyPanel.current : resumePanel.current
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function switchResume(id: string) {
    syncEditorToStore()
    setActiveResumeId(id)
    closeModal()
    selectTab('resume')
  }

  function switchVacancy(id: string) {
    const nextVac = vacancies.find(v => v.id === id)
    setActiveVacancyId(id)
    setHasUncheckedEdits(false)
    if (nextVac) {
      const resumeText = editor.current?.innerText ?? htmlToPlainText(activeResume.html)
      const result = analyzeResume(resumeText, nextVac.text)
      setAnalysis(result)
      setLastCheckedScore(result.overallScore)
      setCheckedDelta(0)
      notify(`Выбрана вакансия «${nextVac.title}» (${nextVac.company})`)
    }
    closeModal()
  }

  function handleCreateResume(event: FormEvent) {
    event.preventDefault()
    syncEditorToStore()

    const roleTitle = newResumeTitle.trim() || 'Новое резюме'
    const candidate = newResumeName.trim() || 'Имя Фамилия'
    const html =
      newResumeMode === 'paste' && newResumePastedText.trim()
        ? convertPlainTextToResumeHtml(candidate, roleTitle, newResumePastedText)
        : createTemplateResumeHtml(candidate, roleTitle)

    const created: ResumeDocument = {
      id: `resume-${Date.now()}`,
      title: roleTitle,
      candidateName: candidate,
      html,
      isPreset: false,
      updatedAt: formatNowLabel(),
    }

    setResumes(prev => [created, ...prev])
    setActiveResumeId(created.id)
    setNewResumeTitle('')
    setNewResumeName('')
    setNewResumePastedText('')
    setNewResumeMode('template')
    closeModal()
    selectTab('resume')
    notify(`Создано новое резюме «${roleTitle}»`)
  }

  function deleteResume(id: string) {
    if (resumes.length <= 1) return
    const target = resumes.find(r => r.id === id)
    if (!target || target.isPreset) return

    const remaining = resumes.filter(r => r.id !== id)
    setResumes(remaining)
    if (activeResume.id === id) {
      setActiveResumeId(remaining[0].id)
    }
    notify(`Резюме «${target.title}» удалено`)
  }

  function handleSaveVacancyForm(event: FormEvent) {
    event.preventDefault()

    const title = vacancyFormTitle.trim() || 'Новая вакансия'
    const companyName = vacancyFormCompany.trim() || 'Компания'
    const text = vacancyFormText.trim()

    if (vacancyModalView === 'edit' && editingVacancyId) {
      setVacancies(prev =>
        prev.map(v =>
          v.id === editingVacancyId
            ? { ...v, title, company: companyName, text, updatedAt: formatNowLabel() }
            : v
        )
      )
      if (editingVacancyId === activeVacancy.id) {
        recalculate(text)
      }
      setVacancyModalView('list')
      setEditingVacancyId(null)
      notify(`Вакансия «${title}» обновлена`)
      return
    }

    const created: VacancyDocument = {
      id: `vacancy-${Date.now()}`,
      title,
      company: companyName,
      text,
      isPreset: false,
      updatedAt: formatNowLabel(),
    }

    setVacancies(prev => [created, ...prev])
    setActiveVacancyId(created.id)
    setVacancyFormTitle('')
    setVacancyFormCompany('')
    setVacancyFormText('')
    closeModal()

    const resumeText = editor.current?.innerText ?? htmlToPlainText(activeResume.html)
    const result = analyzeResume(resumeText, text)
    setAnalysis(result)
    setLastCheckedScore(result.overallScore)
    setCheckedDelta(0)
    setHasUncheckedEdits(false)
    notify(`Добавлена вакансия «${title}» (${companyName})`)
  }

  function deleteVacancy(id: string) {
    if (vacancies.length <= 1) return
    const target = vacancies.find(v => v.id === id)
    if (!target || target.isPreset) return

    const remaining = vacancies.filter(v => v.id !== id)
    setVacancies(remaining)
    if (activeVacancy.id === id) {
      setActiveVacancyId(remaining[0].id)
    }
    notify(`Вакансия «${target.title}» удалена`)
  }

  function analyze() {
    if (analyzeTimer.current !== null) {
      window.clearTimeout(analyzeTimer.current)
    }
    syncEditorToStore()
    setBusy(true)
    analyzeTimer.current = window.setTimeout(() => {
      analyzeTimer.current = null
      const next = recalculate()
      const delta = lastCheckedScore !== null ? next.overallScore - lastCheckedScore : 0
      setCheckedDelta(delta)
      setLastCheckedScore(next.overallScore)
      setHasUncheckedEdits(false)
      setBusy(false)
      setAnalyzed(true)

      const deltaSuffix = delta > 0 ? ` (+${delta} к прошлой проверке)` : delta < 0 ? ` (${delta} к прошлой проверке)` : ''
      notify(`Анализ обновлён: Overall Score ${next.overallScore}/100${deltaSuffix}`)
    }, 450)
  }

  function applyRecommendation(rec: Recommendation) {
    const root = editor.current
    if (!root) return

    if (rec.action.type === 'focus-vacancy') {
      selectTab('vacancy')
      return
    }

    if (rec.action.type === 'focus-editor') {
      selectTab('resume')
      root.focus()
      notify('Отредактируйте текст прямо в документе — оценка обновится сразу')
      return
    }

    if (rec.action.type === 'insert-metric') {
      const list = root.querySelector('.experience ul')
      const item = document.createElement('li')
      item.className = 'inserted-text'
      item.textContent = 'Повысил [ключевую метрику] на [X%] благодаря [решению]. Замените скобки на реальные цифры.'
      if (list) list.appendChild(item)
      else root.appendChild(item)
      setHasUncheckedEdits(true)
      syncEditorToStore()
      selectTab('resume')
      recalculate()
      notify('Шаблон добавлен — замените [X%] на реальные цифры для роста оценки')
      return
    }

    if (rec.action.type === 'insert-skills') {
      const skillList = root.querySelector('.resume-skill-list')
      for (const skill of rec.action.skills) {
        if (skillList) {
          const tag = document.createElement('span')
          tag.className = 'inserted-text'
          tag.textContent = skill
          skillList.appendChild(tag)
        } else {
          const p = document.createElement('p')
          p.className = 'inserted-text'
          p.textContent = `Навык: ${skill}`
          root.appendChild(p)
        }
      }
      setHasUncheckedEdits(true)
      syncEditorToStore()
      selectTab('resume')
      recalculate()
      notify(`Добавлено в резюме: ${rec.action.skills.join(', ')}. Проверьте соответствие вашему опыту.`)
      return
    }

    if (rec.action.type === 'insert-summary') {
      const section = document.createElement('div')
      section.className = 'resume-section inserted-text'
      section.innerHTML = '<h3>О СЕБЕ</h3><p>Специализируюсь на прикладных задачах: связываю цели продукта с технической реализацией и довожу решения до результата.</p>'
      root.insertBefore(section, root.children[2] ?? null)
      setHasUncheckedEdits(true)
      syncEditorToStore()
      selectTab('resume')
      recalculate()
      notify('Раздел «О себе» добавлен — адаптируйте формулировку под себя')
    }
  }

  async function exportPdf() {
    if (exportingPdf) return
    syncEditorToStore()
    setExportingPdf(true)
    try {
      const fileTitle = `${activeResume.title} — резюме`
      await exportResumeToPdf(editor.current, activeResume.html, fileTitle)
      notify(`Файл «${fileTitle}.pdf» скачан`)
    } catch {
      notify('Не удалось сформировать PDF — попробуйте ещё раз')
    } finally {
      setExportingPdf(false)
    }
  }

  function downloadTxt() {
    const blob = new Blob([editor.current?.innerText || 'Резюме'], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${activeResume.title} — резюме.txt`
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Резюме экспортировано в TXT')
  }

  const score = analysis.overallScore
  const scoreDelta = hasUncheckedEdits && lastCheckedScore !== null
    ? score - lastCheckedScore
    : checkedDelta

  const resumeSummaries = useMemo(() => {
    return resumes.map(item => {
      const text = item.id === activeResume.id && editor.current
        ? editor.current.innerText
        : htmlToPlainText(item.html)
      const result = item.id === activeResume.id
        ? analysis
        : analyzeResume(text, activeVacancy.text)
      return {
        item,
        score: result.overallScore,
        wordCount: result.stats.wordCount,
      }
    })
  }, [resumes, activeResume.id, activeVacancy.text, analysis])

  const vacancySummaries = useMemo(() => {
    const currentResumeText = editor.current?.innerText ?? htmlToPlainText(activeResume.html)
    return vacancies.map(item => {
      const result = item.id === activeVacancy.id
        ? analysis
        : analyzeResume(currentResumeText, item.text)
      return {
        item,
        matchScore: result.match.score,
        totalSkills: result.match.found.length + result.match.missing.length,
      }
    })
  }, [vacancies, activeVacancy.id, activeResume.html, analysis])

  const initials = getInitials(activeResume.candidateName)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Job for all — главная">
          <span className="brand-mark"><span /><span /><span /></span>job for all<span className="brand-dot">.</span>
        </a>
        <button className="workspace" onClick={openResumesModal}>
          <span className="workspace-avatar">{initials.charAt(0)}</span>
          <span>Личное пространство<small>Бесплатный план</small></span>
          <span className="workspace-chevron">⌄</span>
        </button>
        <div className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <nav>
          <button onClick={openResumesModal}><Icon name="grid" />Обзор</button>
          <button className={modal === 'vacancies' ? '' : 'active'} onClick={openResumesModal}>
            <Icon name="file" />Мои резюме<span className="nav-count">{resumes.length}</span>
          </button>
          <button className={modal === 'vacancies' ? 'active' : ''} onClick={() => openVacanciesModal('list')}>
            <Icon name="briefcase" />Вакансии<span className="nav-count">{vacancies.length}</span>
          </button>
        </nav>
        <div className="sidebar-project">
          <div className="nav-label">НЕДАВНЕЕ</div>
          {resumes.slice(0, 4).map(item => (
            <button
              key={item.id}
              className={item.id === activeResume.id ? 'active-recent' : ''}
              onClick={() => switchResume(item.id)}
            >
              <span className="project-dot" />
              <span className="recent-title">{item.title}</span>
              <Icon name="more" size={16} />
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-title"><Icon name="bolt" size={17} />Больше возможностей</div>
            <p>Следующий шаг в карьере<br />начинается с сильного резюме.</p>
            <button onClick={() => notify('Pro скоро появится. Сейчас все инструменты доступны бесплатно.')}>Открыть Pro <Icon name="arrow" size={14} /></button>
          </div>
          <button className="help-button" onClick={() => setModal('help')}><Icon name="help" />Помощь и поддержка<Icon name="external" size={13} /></button>
          <button className="profile" onClick={() => notify(`Сохранено в браузере: резюме — ${resumes.length}, вакансий — ${vacancies.length}`)}>
            <span className="profile-avatar">{initials}</span>
            <span>{activeResume.candidateName}<small>Личный аккаунт</small></span>
            <Icon name="more" size={18} />
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <Icon name="file" size={16} />
            <button onClick={openResumesModal}>Мои резюме</button>
            <span>/</span>
            <strong>{activeResume.title}</strong>
          </div>
          <div className="topbar-right">
            <span
              className="save-status"
              title="Все правки автоматически сохраняются в локальной памяти этого браузера (localStorage) и остаются после перезагрузки страницы"
            >
              <span />Автосохранение
            </span>
            <button className="icon-button" aria-label="Помощь" onClick={() => setModal('help')}><Icon name="help" size={18} /></button>
            <span className="small-avatar">{initials}</span>
          </div>
        </header>

        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">ВАШ СЛЕДУЮЩИЙ КАРЬЕРНЫЙ ШАГ</div>
              <h1>Хорошее резюме. Больше возможностей.</h1>
              <p>Покажите свой опыт с лучшей стороны — система сразу пересчитает оценку.</p>
            </div>
            <span className="ai-label"><Icon name="spark" size={14} /> Live Resume Analyzer</span>
          </div>

          <section className="document-toolbar">
            <div className="document-title">
              <span className="document-icon"><Icon name="file" size={21} /></span>
              <div>
                <h2>
                  {activeResume.title}{' '}
                  <span className="draft">{activeResume.isPreset ? 'Демо' : 'Черновик'}</span>
                </h2>
                <p>Обновлено {analyzed ? 'только что' : activeResume.updatedAt}<span>·</span>{analysis.stats.wordCount} слов</p>
              </div>
            </div>
            <div className="toolbar-actions">
              <button className="button secondary" onClick={exportPdf} disabled={exportingPdf}>
                <Icon name="download" size={16} />{exportingPdf ? 'Готовим PDF...' : 'Экспорт PDF'}
              </button>
              <button className={`button primary ${busy ? 'loading' : ''}`} onClick={analyze} disabled={busy}>
                <Icon name="spark" size={16} />
                {busy ? 'Анализируем...' : 'Анализировать'}
                {!busy && <span className="key-hint">↵</span>}
              </button>
            </div>
          </section>

          <div className="work-area">
            <div className="editor-stack">
              <section className="editor-panel" ref={resumePanel}>
                <div className="panel-tabs">
                  <div className="tabs">
                    <button className={tab === 'resume' ? 'selected' : ''} onClick={() => selectTab('resume')}><Icon name="file" size={15} />Резюме</button>
                    <button className={tab === 'vacancy' ? 'selected' : ''} onClick={() => selectTab('vacancy')}><Icon name="briefcase" size={15} />Вакансия<span className="tab-dot" /></button>
                  </div>
                  <div className="editor-settings">
                    <span>Авторасчёт</span>
                    <span className="saved-check"><Icon name="check" size={12} /></span>
                    <div className="menu-wrap">
                      <button className="icon-button" aria-label="Настройки редактора" onClick={() => setMenu(!menu)}><Icon name="more" size={19} /></button>
                      {menu && (
                        <div className="settings-menu">
                          <button onClick={() => { setHighlight(!highlight); setMenu(false) }}>{highlight ? 'Выключить' : 'Включить'} подсветку навыков</button>
                          <button onClick={() => { void exportPdf(); setMenu(false) }}>Скачать PDF</button>
                          <button onClick={() => { downloadTxt(); setMenu(false) }}>Скачать как TXT</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="editor-hint">
                  <span><Icon name="spark" size={14} /><span>Редактируйте текст прямо в документе — баллы и изменения сохраняются автоматически.</span></span>
                  <span className="editable-label">Редактор</span>
                </div>
                <div
                  className={`resume-page ${highlight ? '' : 'no-highlight'}`}
                  ref={editor}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => {
                    setHasUncheckedEdits(true)
                    syncEditorToStore()
                    recalculate()
                  }}
                  spellCheck={false}
                  role="textbox"
                  aria-label="Редактор резюме"
                  aria-multiline
                />
                <footer className="editor-footer">
                  <span><span className="highlight-dot" />Найдено метрик в опыте: {analysis.stats.metricsCount}</span>
                  <span>{analysis.stats.wordCount} слов <span className="footer-divider">|</span> Редактируемый документ</span>
                </footer>
              </section>

              <section className="vacancy-editor" ref={vacancyPanel}>
                <div className="vacancy-editor-header">
                  <div>
                    <span className="section-kicker">ЦЕЛЕВАЯ ВАКАНСИЯ</span>
                    <h2>{activeVacancy.title}</h2>
                    <p className="vacancy-company">{activeVacancy.company} · Сохранено в списке вакансий ({vacancies.length})</p>
                  </div>
                  <div className="vacancy-editor-actions">
                    <button type="button" className="button secondary compact" onClick={() => openVacanciesModal('list')}>
                      <Icon name="briefcase" size={14} />Все вакансии
                    </button>
                    <button type="button" className="button secondary compact" onClick={() => openVacanciesModal('create')}>
                      <Icon name="plus" size={14} />Новая
                    </button>
                  </div>
                </div>
                <label>
                  Описание и требования
                  <textarea
                    value={activeVacancy.text}
                    placeholder="Вставьте описание вакансии (обязанности, стек, требования)..."
                    onChange={e => {
                      updateActiveVacancy({ text: e.target.value, updatedAt: formatNowLabel() })
                      setHasUncheckedEdits(true)
                    }}
                  />
                </label>
                <div className="vacancy-note">
                  <Icon name="help" size={17} />Изменения текста сохраняются в выбранной вакансии. Чтобы не перезаписывать демо-пример, нажмите «Новая».
                </div>
                <button className="button primary" onClick={analyze} disabled={busy}>
                  <Icon name="spark" size={16} />{busy ? 'Анализируем...' : 'Сравнить с резюме'}
                </button>
              </section>
            </div>

            <aside className={`analysis-panel ${busy ? 'analyzing' : ''}`}>
              <div className="analysis-heading">
                <h2><span className="analysis-spark"><Icon name="spark" size={17} /></span>Анализ резюме</h2>
                <span className="live-badge"><span />{busy ? 'Анализируем' : 'Live'}</span>
              </div>
              <div className="analysis-body">
                <div className="score-card">
                  <div className="score-card-top">
                    <span>Overall Score</span>
                    <span className="score-change">
                      {scoreDelta > 0 ? `↗ +${scoreDelta}` : scoreDelta < 0 ? `↘ ${scoreDelta}` : '• 0'}{' '}
                      <span>к прошлой проверке</span>
                    </span>
                  </div>
                  <div className="overall-score">
                    <strong>{score}<span>/ 100</span></strong>
                    <span className="good-badge">{analysis.verdict}</span>
                  </div>
                  <div className="score-bars">
                    {Array.from({ length: 40 }, (_, i) => (
                      <span key={i} className={i < Math.round(score / 2.5) ? 'filled' : ''} />
                    ))}
                  </div>
                  <p>{analysis.summaryText}</p>
                  <div className="score-breakdown">
                    <span>Структура <b>{analysis.breakdown.structure}<span>/100</span></b></span>
                    <span>Содержание <b>{analysis.breakdown.content}<span>/100</span></b></span>
                    <span>Ясность <b>{analysis.breakdown.clarity}<span>/100</span></b></span>
                  </div>
                </div>

                <div className="match-card">
                  <div className="section-title">
                    <h3>Соответствие вакансии</h3>
                    <button aria-label="Управлять вакансиями" onClick={() => openVacanciesModal('list')}><Icon name="settings" size={15} /></button>
                  </div>
                  <button className="target-job" onClick={() => openVacanciesModal('list')}>
                    <span className="company-logo">{activeVacancy.company.charAt(0) || 'V'}</span>
                    <span><strong>{activeVacancy.title}</strong><small>{activeVacancy.company}<span>·</span>сменить вакансию</small></span>
                    <Icon name="chevron" size={15} />
                  </button>
                  <div className="match-score-row">
                    <span>Match Score <Icon name="help" size={13} /></span>
                    <strong>{analysis.match.score !== null ? analysis.match.score : '—'}<small>{analysis.match.score !== null ? '%' : ''}</small></strong>
                  </div>
                  <div className="match-progress">
                    <span style={{ width: `${analysis.match.score ?? 0}%` }} />
                  </div>
                  <p className="match-caption">{analysis.match.caption}</p>

                  <div className="skills-group">
                    <div className="skills-title">
                      <span><span className="status-dot green" />Найденные навыки</span>
                      <b>{analysis.match.found.length}</b>
                    </div>
                    <div className="skill-tags found">
                      {analysis.match.found.length > 0 ? (
                        analysis.match.found.map(s => <span key={s}><Icon name="check" size={11} />{s}</span>)
                      ) : (
                        <span>Пока нет совпадений</span>
                      )}
                    </div>
                  </div>

                  <div className="skills-group missing-group">
                    <div className="skills-title">
                      <span><span className="status-dot amber" />Стоит добавить</span>
                      <b>{analysis.match.missing.length}</b>
                    </div>
                    <div className="skill-tags missing">
                      {analysis.match.missing.length > 0 ? (
                        analysis.match.missing.map(s => (
                          <button key={s} title="Показать в вакансии" onClick={() => selectTab('vacancy')}>
                            <Icon name="plus" size={11} />{s}
                          </button>
                        ))
                      ) : (
                        <span>Все ключевые навыки найдены</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="recommendations">
                  <div className="section-title">
                    <h3>Что можно улучшить <span className="rec-count">{analysis.recommendations.length}</span></h3>
                    <Icon name="spark" size={15} />
                  </div>
                  {analysis.recommendations.map((rec, i) => (
                    <article className="recommendation" key={rec.id}>
                      <div className="rec-top">
                        <span className={`priority ${rec.kind}`}>{rec.tag}</span>
                        <span className="rec-impact">{rec.impact}</span>
                      </div>
                      <h4>{rec.title}</h4>
                      <p>{rec.text}</p>
                      <button onClick={() => applyRecommendation(rec)}>
                        {rec.buttonLabel}
                        <Icon name={i === 0 ? 'spark' : 'arrow'} size={13} />
                      </button>
                    </article>
                  ))}
                  {analysis.recommendations.length === 0 && (
                    <div className="all-done">
                      <Icon name="check" size={22} />
                      <h4>Отличная работа!</h4>
                      <p>Критических замечаний нет: структура, метрики и навыки соответствуют вакансии.</p>
                    </div>
                  )}
                </div>

                <div className="analysis-disclaimer">
                  <Icon name="spark" size={12} />
                  <span>Оценка строится по тексту резюме и вакансии.<br />Финальное решение всегда за вами.</span>
                </div>
              </div>
            </aside>
          </div>

          <div className="workspace-footer">
            <span><span className="privacy-dot" />Расчёт и автосохранение работают локально в вашем браузере</span>
            <span>Создано для вашего следующего шага.</span>
          </div>
        </main>
      </div>

      {notice && (
        <div className="toast" role="status">
          <span><Icon name="check" size={15} /></span>
          {notice}
          <button aria-label="Закрыть уведомление" onClick={dismissNotice}><Icon name="close" size={14} /></button>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <section
            className="modal"
            role="dialog"
            aria-modal
            aria-label={modal === 'vacancies' ? 'Вакансии' : modal === 'resumes' ? 'Мои резюме' : 'Помощь'}
            onClick={e => e.stopPropagation()}
          >
            <button className="modal-close icon-button" onClick={closeModal} aria-label="Закрыть">
              <Icon name="close" />
            </button>
            <span className="modal-symbol">
              <Icon name={modal === 'vacancies' ? 'briefcase' : modal === 'resumes' ? 'file' : 'help'} size={24} />
            </span>

            {modal === 'vacancies' ? (
              <>
                <h2>
                  {vacancyModalView === 'create'
                    ? 'Новая вакансия'
                    : vacancyModalView === 'edit'
                      ? 'Редактирование вакансии'
                      : 'Вакансии'}
                </h2>
                <p>
                  {vacancyModalView === 'list'
                    ? 'Сохраняйте разные вакансии и сравнивайте с ними любое из ваших резюме — совпадение пересчитается мгновенно.'
                    : 'Укажите должность, компанию и требования — анализатор автоматически выделит ключевые навыки.'}
                </p>

                {vacancyModalView === 'list' ? (
                  <>
                    <button
                      type="button"
                      className="new-resume-trigger"
                      onClick={() => {
                        setVacancyFormTitle('')
                        setVacancyFormCompany('')
                        setVacancyFormText('')
                        setEditingVacancyId(null)
                        setVacancyModalView('create')
                      }}
                    >
                      <Icon name="plus" size={16} />
                      Добавить новую вакансию
                    </button>

                    <div className="resume-list">
                      {vacancySummaries.map(({ item, matchScore, totalSkills }) => {
                        const isActive = item.id === activeVacancy.id
                        return (
                          <div key={item.id} className={`resume-list-row ${isActive ? 'active' : ''}`}>
                            <button
                              type="button"
                              className="resume-list-item"
                              onClick={() => switchVacancy(item.id)}
                            >
                              <Icon name="briefcase" size={22} />
                              <span className="resume-item-meta">
                                <strong>
                                  {item.title}
                                  {item.isPreset && <span className="preset-badge">Демо</span>}
                                  {isActive && <span className="active-badge">Выбрана</span>}
                                </strong>
                                <small>{item.company} · навыков: {totalSkills}</small>
                              </span>
                              <span className="list-score">{matchScore !== null ? `${matchScore}%` : '—'}</span>
                              <Icon name="chevron" size={16} />
                            </button>
                            <button
                              type="button"
                              className="resume-action-btn"
                              title="Редактировать вакансию"
                              aria-label={`Редактировать вакансию ${item.title}`}
                              onClick={() => startEditVacancy(item)}
                            >
                              <Icon name="edit" size={15} />
                            </button>
                            {!item.isPreset && (
                              <button
                                type="button"
                                className="resume-delete-btn"
                                title="Удалить вакансию"
                                aria-label={`Удалить вакансию ${item.title}`}
                                onClick={() => deleteVacancy(item.id)}
                              >
                                <Icon name="trash" size={15} />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="modal-footnote">
                      В этом рабочем пространстве вакансий: {vacancies.length}. Процент справа — совпадение с открытым резюме «{activeResume.title}».
                    </div>
                  </>
                ) : (
                  <form className="new-resume-form" onSubmit={handleSaveVacancyForm}>
                    <label>
                      Должность
                      <input
                        required
                        autoFocus
                        placeholder="Например: Стажёр в classic ML"
                        value={vacancyFormTitle}
                        onChange={e => setVacancyFormTitle(e.target.value)}
                      />
                    </label>
                    <label>
                      Компания
                      <input
                        required
                        placeholder="Например: Сбер"
                        value={vacancyFormCompany}
                        onChange={e => setVacancyFormCompany(e.target.value)}
                      />
                    </label>
                    <label>
                      Описание и требования
                      <textarea
                        placeholder="Вставьте текст вакансии целиком — анализатор сам извлечёт стек и ключевые навыки..."
                        value={vacancyFormText}
                        onChange={e => setVacancyFormText(e.target.value)}
                      />
                    </label>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                          setVacancyModalView('list')
                          setEditingVacancyId(null)
                        }}
                      >
                        Назад
                      </button>
                      <button type="submit" className="button primary">
                        <Icon name={vacancyModalView === 'edit' ? 'check' : 'plus'} size={15} />
                        {vacancyModalView === 'edit' ? 'Сохранить изменения' : 'Добавить вакансию'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            ) : modal === 'resumes' ? (
              <>
                <h2>Мои резюме</h2>
                <p>Создавайте отдельные резюме под разные направления — предустановленный пример останется нетронутым, а все правки сохраняются автоматически.</p>

                {!creatingResume ? (
                  <>
                    <button
                      type="button"
                      className="new-resume-trigger"
                      onClick={() => setCreatingResume(true)}
                    >
                      <Icon name="plus" size={16} />
                      Добавить новое резюме
                    </button>

                    <div className="resume-list">
                      {resumeSummaries.map(({ item, score: itemScore, wordCount }) => {
                        const isActive = item.id === activeResume.id
                        return (
                          <div key={item.id} className={`resume-list-row ${isActive ? 'active' : ''}`}>
                            <button
                              type="button"
                              className="resume-list-item"
                              onClick={() => switchResume(item.id)}
                            >
                              <Icon name="file" size={24} />
                              <span className="resume-item-meta">
                                <strong>
                                  {item.title}
                                  {item.isPreset && <span className="preset-badge">Демо</span>}
                                  {isActive && <span className="active-badge">Открыто</span>}
                                </strong>
                                <small>{item.candidateName} · {wordCount} слов</small>
                              </span>
                              <span className="list-score">{itemScore}</span>
                              <Icon name="chevron" size={16} />
                            </button>
                            {!item.isPreset && (
                              <button
                                type="button"
                                className="resume-delete-btn"
                                title="Удалить резюме"
                                aria-label={`Удалить резюме ${item.title}`}
                                onClick={() => deleteResume(item.id)}
                              >
                                <Icon name="trash" size={15} />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="modal-footnote">
                      В этом рабочем пространстве резюме: {resumes.length}. Баллы рассчитаны относительно вакансии «{activeVacancy.title}».
                    </div>
                  </>
                ) : (
                  <form className="new-resume-form" onSubmit={handleCreateResume}>
                    <label>
                      Желаемая должность / название резюме
                      <input
                        required
                        autoFocus
                        placeholder="Например: ML Engineer"
                        value={newResumeTitle}
                        onChange={e => setNewResumeTitle(e.target.value)}
                      />
                    </label>
                    <label>
                      Имя и фамилия
                      <input
                        placeholder="Например: Егор Лаптуров"
                        value={newResumeName}
                        onChange={e => setNewResumeName(e.target.value)}
                      />
                    </label>

                    <div className="mode-switch" role="tablist" aria-label="Формат создания резюме">
                      <button
                        type="button"
                        className={newResumeMode === 'template' ? 'selected' : ''}
                        onClick={() => setNewResumeMode('template')}
                      >
                        Чистый шаблон
                      </button>
                      <button
                        type="button"
                        className={newResumeMode === 'paste' ? 'selected' : ''}
                        onClick={() => setNewResumeMode('paste')}
                      >
                        Вставить готовый текст
                      </button>
                    </div>

                    {newResumeMode === 'paste' && (
                      <label>
                        Текст резюме
                        <textarea
                          placeholder="Вставьте текст вашего резюме — разделы и пункты списков оформятся автоматически..."
                          value={newResumePastedText}
                          onChange={e => setNewResumePastedText(e.target.value)}
                        />
                      </label>
                    )}

                    <div className="form-actions">
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => setCreatingResume(false)}
                      >
                        Назад
                      </button>
                      <button type="submit" className="button primary">
                        <Icon name="plus" size={15} />Создать резюме
                      </button>
                    </div>
                  </form>
                )}
              </>
            ) : (
              <>
                <h2>Как работает оценка резюме</h2>
                <p>Overall Score считается по четырём критериям в реальном времени.</p>
                <div className="help-steps">
                  <div><b>1</b><span><strong>Структура (20%)</strong><p>Наличие контактов, раздела «О себе», опыта, навыков и образования.</p></span></div>
                  <div><b>2</b><span><strong>Содержание (35%) и Ясность (20%)</strong><p>Цифры и метрики, глаголы действия, длина фраз и отсутствие клише.</p></span></div>
                  <div><b>3</b><span><strong>Match Score (25%)</strong><p>Доля ключевых навыков выбранной вакансии, найденных в тексте резюме.</p></span></div>
                </div>
                <div className="demo-note">Все резюме и вакансии хранятся локально в памяти вашего браузера (localStorage) и не отправляются на сторонние серверы.</div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
