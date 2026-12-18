import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { analyzeResume, type AnalysisResult, type Recommendation } from './analyzer'

type IconName =
  | 'grid' | 'file' | 'briefcase' | 'spark' | 'chevron' | 'plus' | 'arrow'
  | 'check' | 'download' | 'more' | 'link' | 'mail' | 'pin' | 'help'
  | 'settings' | 'close' | 'external' | 'clock' | 'bolt'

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
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

// Статическое стартовое содержимое резюме изолировано в memo,
// чтобы React не перезаписывал пользовательские правки внутри contentEditable
const ResumeInitialContent = memo(function ResumeInitialContent() {
  return (
    <>
      <div className="resume-person">
        <h2>Александр Морозов</h2>
        <p>Product Designer</p>
      </div>
      <div className="resume-contacts">
        <span><Icon name="pin" size={12} />Москва, Россия</span>
        <span><Icon name="mail" size={12} />alex.morozov@gmail.com</span>
        <span><Icon name="link" size={12} />behance.net/alexmorozov</span>
      </div>
      <div className="resume-section">
        <h3>О СЕБЕ</h3>
        <p>Продуктовый дизайнер с опытом более 4 лет. Проектирую понятные интерфейсы для веба и мобильных приложений. Превращаю сложные задачи бизнеса в простые и удобные пользовательские решения.</p>
      </div>
      <div className="resume-section experience">
        <h3>ОПЫТ РАБОТЫ</h3>
        <div className="job-heading"><h4>Product Designer</h4><span>Июнь 2022 — настоящее время</span></div>
        <div className="job-company">Точка <span>· Финтех, B2B SaaS</span></div>
        <ul>
          <li>Проектировал интерфейсы личного кабинета для малого и среднего бизнеса.</li>
          <li>Проводил <mark>UX-исследования</mark>: глубинные интервью, юзабилити-тестирования и анализ пользовательских сценариев.</li>
          <li>Создавал интерактивные <mark>прототипы</mark> и UI-макеты в <mark>Figma</mark>, сопровождал реализацию с командой разработки.</li>
          <li>Участвовал в развитии компонентной библиотеки продукта.</li>
        </ul>
        <div className="job-heading second-job"><h4>UI/UX Designer</h4><span>Август 2020 — Май 2022</span></div>
        <div className="job-company">Digital Bureau <span>· Дизайн-студия</span></div>
        <ul>
          <li>Разрабатывал веб-сайты и мобильные приложения для клиентов из e-commerce и EdTech.</li>
          <li>Создавал <mark>user flow</mark>, вайрфреймы и визуальные концепции.</li>
          <li>Презентовал решения клиентам и работал с обратной связью.</li>
        </ul>
      </div>
      <div className="resume-section">
        <h3>НАВЫКИ</h3>
        <div className="resume-skill-list">
          {['Figma', 'UI Design', 'UX Research', 'Прототипирование', 'User Flow', 'Auto Layout', 'Adobe Photoshop', 'HTML / CSS'].map(skill => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      </div>
      <div className="resume-section education">
        <h3>ОБРАЗОВАНИЕ</h3>
        <div className="job-heading"><h4>НИУ «Высшая школа экономики»</h4><span>2016 — 2020</span></div>
        <p>Бакалавриат · Дизайн и визуальные коммуникации</p>
      </div>
    </>
  )
})

const DEFAULT_VACANCY_TEXT =
  'Ищем Product Designer с опытом от 3 лет. Важно: Figma, UX Research, прототипирование, UI Design, дизайн-системы, A/B-тестирование и продуктовая аналитика.'

export default function App() {
  const [tab, setTab] = useState('resume')
  const [busy, setBusy] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState<'vacancy' | 'resumes' | 'help' | null>(null)
  const [vacancy, setVacancy] = useState('Product Designer')
  const [company, setCompany] = useState('Яндекс')
  const [vacancyText, setVacancyText] = useState(DEFAULT_VACANCY_TEXT)
  const [highlight, setHighlight] = useState(true)
  const [menu, setMenu] = useState(false)
  const [saved, setSaved] = useState(true)

  const editor = useRef<HTMLDivElement>(null)
  const resumePanel = useRef<HTMLElement>(null)
  const vacancyPanel = useRef<HTMLElement>(null)
  const noticeTimer = useRef<number | null>(null)
  const analyzeTimer = useRef<number | null>(null)

  const [analysis, setAnalysis] = useState<AnalysisResult>(() => analyzeResume('', DEFAULT_VACANCY_TEXT))
  const [lastCheckedScore, setLastCheckedScore] = useState<number | null>(null)
  const [checkedDelta, setCheckedDelta] = useState(0)
  const [hasUncheckedEdits, setHasUncheckedEdits] = useState(false)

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

  // Очистка активных таймеров при размонтировании компонента
  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current)
      if (analyzeTimer.current !== null) window.clearTimeout(analyzeTimer.current)
    }
  }, [])

  const recalculate = useCallback((customVacancyText?: string) => {
    const resumeText = editor.current?.innerText ?? ''
    const result = analyzeResume(resumeText, customVacancyText ?? vacancyText)
    setAnalysis(result)
    setLastCheckedScore(prev => (prev === null ? result.overallScore : prev))
    return result
  }, [vacancyText])

  // Первичный расчёт после монтирования DOM резюме
  useEffect(() => {
    recalculate(DEFAULT_VACANCY_TEXT)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Пересчёт при изменении текста вакансии
  useEffect(() => {
    recalculate(vacancyText)
  }, [vacancyText, recalculate])

  function selectTab(next: string) {
    setTab(next)
    const panel = next === 'vacancy' ? vacancyPanel.current : resumePanel.current
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function analyze() {
    if (analyzeTimer.current !== null) {
      window.clearTimeout(analyzeTimer.current)
    }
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
      setSaved(true)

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
      item.textContent = 'Повысил [ключевую метрику] на [X%] благодаря [дизайн-решению]. Замените скобки на реальные цифры.'
      if (list) list.appendChild(item)
      else root.appendChild(item)
      setSaved(false)
      setHasUncheckedEdits(true)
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
      setSaved(false)
      setHasUncheckedEdits(true)
      selectTab('resume')
      recalculate()
      notify(`Добавлено в резюме: ${rec.action.skills.join(', ')}. Проверьте соответствие вашему опыту.`)
      return
    }

    if (rec.action.type === 'insert-summary') {
      const section = document.createElement('div')
      section.className = 'resume-section inserted-text'
      section.innerHTML = '<h3>О СЕБЕ</h3><p>Специализируюсь на продуктовых задачах: связываю цели бизнеса с потребностями пользователей и довожу решения от гипотезы до запуска.</p>'
      root.insertBefore(section, root.children[2] ?? null)
      setSaved(false)
      setHasUncheckedEdits(true)
      selectTab('resume')
      recalculate()
      notify('Раздел «О себе» добавлен — адаптируйте формулировку под себя')
    }
  }

  function download() {
    const blob = new Blob([editor.current?.innerText || 'Резюме'], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${vacancy} — резюме.txt`
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Резюме экспортировано в TXT')
  }

  const score = analysis.overallScore
  const scoreDelta = hasUncheckedEdits && lastCheckedScore !== null
    ? score - lastCheckedScore
    : checkedDelta

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Job for all — главная">
          <span className="brand-mark"><span /><span /><span /></span>job for all<span className="brand-dot">.</span>
        </a>
        <button className="workspace" onClick={() => setModal('resumes')}>
          <span className="workspace-avatar">A</span>
          <span>Личное пространство<small>Бесплатный план</small></span>
          <span className="workspace-chevron">⌄</span>
        </button>
        <div className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <nav>
          <button onClick={() => setModal('resumes')}><Icon name="grid" />Обзор</button>
          <button className="active" onClick={() => { selectTab('resume'); setModal(null) }}><Icon name="file" />Мои резюме<span className="nav-count">1</span></button>
          <button onClick={() => setModal('vacancy')}><Icon name="briefcase" />Вакансии<span className="tiny-dot" /></button>
        </nav>
        <div className="sidebar-project">
          <div className="nav-label">НЕДАВНЕЕ</div>
          <button onClick={() => selectTab('resume')}><span className="project-dot" />{vacancy}<Icon name="more" size={16} /></button>
        </div>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-title"><Icon name="bolt" size={17} />Больше возможностей</div>
            <p>Следующий шаг в карьере<br />начинается с сильного резюме.</p>
            <button onClick={() => notify('Pro скоро появится. Сейчас все инструменты доступны бесплатно.')}>Открыть Pro <Icon name="arrow" size={14} /></button>
          </div>
          <button className="help-button" onClick={() => setModal('help')}><Icon name="help" />Помощь и поддержка<Icon name="external" size={13} /></button>
          <button className="profile" onClick={() => notify('Личное пространство Александра · Бесплатный план')}>
            <span className="profile-avatar">АМ</span>
            <span>Александр Морозов<small>Личный аккаунт</small></span>
            <Icon name="more" size={18} />
          </button>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <Icon name="file" size={16} />
            <button onClick={() => setModal('resumes')}>Мои резюме</button>
            <span>/</span>
            <strong>{vacancy}</strong>
          </div>
          <div className="topbar-right">
            <span className="save-status"><span />{saved ? 'Все изменения сохранены' : 'Есть изменения'}</span>
            <button className="icon-button" aria-label="Помощь" onClick={() => setModal('help')}><Icon name="help" size={18} /></button>
            <span className="small-avatar">АМ</span>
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
                <h2>{vacancy} <span className="draft">Черновик</span></h2>
                <p>Обновлено {analyzed ? 'только что' : 'сегодня'}<span>·</span>{analysis.stats.wordCount} слов</p>
              </div>
            </div>
            <div className="toolbar-actions">
              <button className="button secondary" onClick={download}><Icon name="download" size={16} />Экспорт</button>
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
                          <button onClick={() => { download(); setMenu(false) }}>Скачать текст резюме</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="editor-hint">
                  <span><Icon name="spark" size={14} /><span>Редактируйте текст прямо в документе — баллы обновляются автоматически.</span></span>
                  <span className="editable-label">Редактор</span>
                </div>
                <div
                  className={`resume-page ${highlight ? '' : 'no-highlight'}`}
                  ref={editor}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => {
                    setSaved(false)
                    setHasUncheckedEdits(true)
                    recalculate()
                  }}
                  spellCheck={false}
                  role="textbox"
                  aria-label="Редактор резюме"
                  aria-multiline
                >
                  <ResumeInitialContent />
                </div>
                <footer className="editor-footer">
                  <span><span className="highlight-dot" />Найдено метрик в опыте: {analysis.stats.metricsCount}</span>
                  <span>{analysis.stats.wordCount} слов <span className="footer-divider">|</span> Редактируемый документ</span>
                </footer>
              </section>

              <section className="vacancy-editor" ref={vacancyPanel}>
                <span className="section-kicker">ЦЕЛЕВАЯ ВАКАНСИЯ</span>
                <h2>{vacancy}</h2>
                <p className="vacancy-company">{company} · Продуктовая команда</p>
                <label>
                  Описание и требования
                  <textarea
                    value={vacancyText}
                    onChange={e => {
                      setVacancyText(e.target.value)
                      setSaved(false)
                      setHasUncheckedEdits(true)
                    }}
                  />
                </label>
                <div className="vacancy-note">
                  <Icon name="help" size={17} />Вставьте любые требования — анализатор выделит ключевые термины и сверит их с резюме.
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
                    <button aria-label="Изменить вакансию" onClick={() => setModal('vacancy')}><Icon name="settings" size={15} /></button>
                  </div>
                  <button className="target-job" onClick={() => setModal('vacancy')}>
                    <span className="company-logo">{company.charAt(0) || 'V'}</span>
                    <span><strong>{vacancy}</strong><small>{company}<span>·</span>целевая роль</small></span>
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
            <span><span className="privacy-dot" />Расчёт выполняется локально в браузере</span>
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
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className="modal"
            role="dialog"
            aria-modal
            aria-label={modal === 'vacancy' ? 'Целевая вакансия' : modal === 'resumes' ? 'Мои резюме' : 'Помощь'}
            onClick={e => e.stopPropagation()}
          >
            <button className="modal-close icon-button" onClick={() => setModal(null)} aria-label="Закрыть">
              <Icon name="close" />
            </button>
            <span className="modal-symbol">
              <Icon name={modal === 'vacancy' ? 'briefcase' : modal === 'resumes' ? 'file' : 'help'} size={24} />
            </span>

            {modal === 'vacancy' ? (
              <>
                <h2>Ваша следующая роль</h2>
                <p>Укажите вакансию, с которой будем сравнивать резюме.</p>
                <label>Должность<input value={vacancy} onChange={e => setVacancy(e.target.value)} /></label>
                <label>Компания<input value={company} onChange={e => setCompany(e.target.value)} /></label>
                <label>
                  Требования
                  <textarea
                    value={vacancyText}
                    onChange={e => {
                      setVacancyText(e.target.value)
                      setSaved(false)
                      setHasUncheckedEdits(true)
                    }}
                  />
                </label>
                <button
                  className="button primary modal-submit"
                  onClick={() => {
                    setModal(null)
                    selectTab('vacancy')
                    recalculate(vacancyText)
                    notify('Вакансия обновлена, совпадение пересчитано')
                  }}
                  disabled={!vacancy.trim() || !company.trim()}
                >
                  Сохранить вакансию<Icon name="arrow" size={16} />
                </button>
              </>
            ) : modal === 'resumes' ? (
              <>
                <h2>Мои резюме</h2>
                <p>Ваш опыт. Ваш следующий шаг.</p>
                <button className="resume-list-item" onClick={() => { setModal(null); selectTab('resume') }}>
                  <Icon name="file" size={25} />
                  <span><strong>{vacancy}</strong><small>Александр Морозов · {analysis.stats.wordCount} слов</small></span>
                  <span className="list-score">{score}</span>
                  <Icon name="chevron" size={16} />
                </button>
                <div className="modal-footnote">В этом рабочем пространстве 1 резюме.</div>
              </>
            ) : (
              <>
                <h2>Как работает оценка резюме</h2>
                <p>Overall Score считается по четырём критериям в реальном времени.</p>
                <div className="help-steps">
                  <div><b>1</b><span><strong>Структура (20%)</strong><p>Наличие контактов, раздела «О себе», опыта, навыков и образования.</p></span></div>
                  <div><b>2</b><span><strong>Содержание (35%) и Ясность (20%)</strong><p>Цифры и метрики, глаголы действия, длина фраз и отсутствие клише.</p></span></div>
                  <div><b>3</b><span><strong>Match Score (25%)</strong><p>Доля ключевых терминов вакансии, найденных в тексте резюме.</p></span></div>
                </div>
                <div className="demo-note">Расчёт выполняется локально на стороне клиента по эвристикам и словарю навыков.</div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
