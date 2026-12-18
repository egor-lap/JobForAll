export type RecommendationAction =
  | { type: 'insert-metric' }
  | { type: 'insert-skills'; skills: string[] }
  | { type: 'insert-summary' }
  | { type: 'focus-vacancy' }
  | { type: 'focus-editor' }

export interface Recommendation {
  id: string
  title: string
  text: string
  tag: string
  impact: string
  estimatedGain: number
  kind: 'high' | 'medium' | 'low'
  buttonLabel: string
  action: RecommendationAction
}

export interface AnalysisResult {
  overallScore: number
  verdict: string
  summaryText: string
  breakdown: {
    structure: number
    content: number
    clarity: number
  }
  match: {
    score: number | null
    found: string[]
    missing: string[]
    caption: string
  }
  stats: {
    wordCount: number
    metricsCount: number
    hasPlaceholders: boolean
    clichesFound: string[]
  }
  recommendations: Recommendation[]
}

interface SkillEntry {
  label: string
  patterns: string[]
}

// Базовый словарь популярных навыков с поддержкой синонимов (RU + EN)
const SKILL_DICTIONARY: SkillEntry[] = [
  // Дизайн и продукт
  { label: 'Figma', patterns: ['figma', 'фигм'] },
  { label: 'UX Research', patterns: ['ux research', 'ux-исследован', 'ux исследован', 'пользовательск исследован', 'глубинн интервью', 'юзабилити'] },
  { label: 'UI Design', patterns: ['ui design', 'ui-дизайн', 'ui дизайн', 'ui-макет', 'интерфейс'] },
  { label: 'Прототипирование', patterns: ['прототипирован', 'прототип', 'prototyping', 'wirefram', 'вайрфрейм'] },
  { label: 'Дизайн-системы', patterns: ['дизайн-систем', 'дизайн систем', 'design system'] },
  { label: 'A/B-тестирование', patterns: ['a/b', 'ab-тест', 'ab тест', 'а/б-тест', 'а/б тест', 'сплит-тест'] },
  { label: 'Продуктовая аналитика', patterns: ['продуктов аналитик', 'product analytics', 'метрик продукт', 'amplitude', 'mixpanel'] },
  { label: 'User Flow', patterns: ['user flow', 'пользовательск сценар', 'cjm', 'customer journey'] },
  { label: 'Auto Layout', patterns: ['auto layout', 'автолейаут'] },
  { label: 'CustDev', patterns: ['custdev', 'кастдев', 'customer development'] },
  { label: 'Adobe Photoshop', patterns: ['photoshop', 'фотошоп'] },
  // Разработка и ML / Data
  { label: 'Python', patterns: ['python', 'питон'] },
  { label: 'Java', patterns: ['java'] },
  { label: 'TypeScript', patterns: ['typescript', 'ts'] },
  { label: 'JavaScript', patterns: ['javascript', 'js'] },
  { label: 'React', patterns: ['react'] },
  { label: 'HTML / CSS', patterns: ['html', 'css'] },
  { label: 'SQL', patterns: ['sql', 'postgresql', 'postgres', 'mysql', 'clickhouse'] },
  { label: 'Git', patterns: ['git', 'github', 'gitlab'] },
  { label: 'Docker', patterns: ['docker', 'докер'] },
  { label: 'PyTorch', patterns: ['pytorch'] },
  { label: 'TensorFlow', patterns: ['tensorflow'] },
  { label: 'scikit-learn', patterns: ['scikit-learn', 'sklearn'] },
  { label: 'LightGBM', patterns: ['lightgbm', 'catboost', 'xgboost'] },
  { label: 'Machine Learning', patterns: ['machine learning', 'машинн обучен', 'ml'] },
  { label: 'Computer Vision', patterns: ['computer vision', 'компьютерн зрен', 'opencv', 'сегментац'] },
  { label: 'NLP', patterns: ['nlp', 'обработк естественн язык', 'llm'] },
  { label: 'FastAPI', patterns: ['fastapi'] },
  { label: 'REST API', patterns: ['rest api', 'restful', 'api'] },
  { label: 'Agile / Scrum', patterns: ['agile', 'scrum', 'kanban', 'jira'] },
]

const ACTION_VERBS = [
  'спроектировал', 'проектирую', 'разработал', 'разрабатывал', 'внедрил', 'запустил',
  'повысил', 'увеличил', 'сократил', 'уменьшил', 'ускорил', 'оптимизировал',
  'автоматизировал', 'создал', 'создавал', 'провел', 'проводил', 'настроил',
  'обучил', 'организовал', 'руководил', 'сформировал', 'построил', 'переработал',
  'designed', 'built', 'developed', 'launched', 'improved', 'reduced', 'led', 'created',
]

const WEAK_PHRASES = [
  'стрессоустойчив', 'коммуникабельн', 'быстро обуча', 'ответственн',
  'уверенн пользовател пк', 'нацелен на результат', 'легко нахожу общий язык',
  'пунктуальн', 'исполнительн', 'участвовал в', 'занимался ', 'работал с ',
]

const STOP_EN_WORDS = new Set([
  'and', 'the', 'for', 'with', 'from', 'that', 'this', 'have', 'will', 'your',
  'years', 'year', 'experience', 'team', 'work', 'senior', 'middle', 'junior',
  'product', 'designer', 'manager', 'developer', 'engineer', 'lead', 'b2b', 'saas',
])

const GENERIC_RU_PREFIXES = [
  'опыт', 'знание', 'умение', 'навык', 'высшее', 'работа', 'желательно',
  'будет плюсом', 'ищем', 'требуется', 'обязательно', 'от ', 'до ', 'более',
]

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[—–−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function containsPattern(normalizedText: string, pattern: string): boolean {
  const normPattern = normalize(pattern)
  if (!normPattern) return false

  const escaped = escapeRegex(normPattern)
  // Короткие термины и чисто латинские слова проверяем с обеих границ,
  // русские основы (длиннее 4 символов) — с левой границы для учёта окончаний.
  const strictEnd = normPattern.length <= 4 || /^[a-z0-9.+/#-]+$/.test(normPattern)
  const regex = new RegExp(
    `(?<![a-zа-я0-9])${escaped}${strictEnd ? '(?![a-zа-я0-9])' : ''}`,
    'i'
  )
  return regex.test(normalizedText)
}

function extractVacancySkills(vacancyText: string): Array<{ label: string; patterns: string[] }> {
  const normVacancy = normalize(vacancyText)
  if (!normVacancy) return []

  const extracted: Array<{ label: string; patterns: string[] }> = []
  const coveredTokens = new Set<string>()

  // 1. Сначала ищем известные навыки из словаря
  for (const entry of SKILL_DICTIONARY) {
    if (entry.patterns.some(p => containsPattern(normVacancy, p))) {
      extracted.push(entry)
      coveredTokens.add(normalize(entry.label))
      entry.patterns.forEach(p => coveredTokens.add(normalize(p)))
    }
  }

  // 2. Fallback: извлекаем перечисления после "Важно:", "Требования:", "Стек:" и т.п.
  const cueMatch = vacancyText.match(/(?:важно|требования|навыки|стек|инструменты|requirements|skills|stack)\s*[:—-]\s*([^\n]+(?:\n[^\n]+)?)/i)
  if (cueMatch?.[1]) {
    const rawItems = cueMatch[1]
      .split(/[,;•\n]|(?:\s+и\s+)|(?:\s+или\s+)/i)
      .map(item => item.replace(/[.!?()]/g, '').trim())
      .filter(item => item.length >= 2 && item.length <= 32)

    for (const item of rawItems) {
      const normItem = normalize(item)
      const wordCount = normItem.split(' ').length
      if (wordCount > 3) continue
      if (GENERIC_RU_PREFIXES.some(prefix => normItem.startsWith(prefix))) continue
      if (Array.from(coveredTokens).some(tok => normItem.includes(tok) || tok.includes(normItem))) continue

      const stem = normItem
        .split(' ')
        .map(w => (/[а-я]/.test(w) && w.length >= 6 ? w.slice(0, -2) : w))
        .join(' ')

      extracted.push({ label: item, patterns: [normItem, stem] })
      coveredTokens.add(normItem)
    }
  }

  // 3. Fallback: подхватываем незнакомые англоязычные техинструменты (например, Kafka, ClickHouse, Redis)
  const latinTokens = vacancyText.match(/\b[A-Za-z][A-Za-z0-9.+#/-]{1,18}\b/g) ?? []
  for (const token of latinTokens) {
    const normTok = normalize(token)
    if (normTok.length < 2 || STOP_EN_WORDS.has(normTok)) continue
    if (Array.from(coveredTokens).some(tok => tok === normTok || tok.includes(normTok))) continue
    extracted.push({ label: token, patterns: [normTok] })
    coveredTokens.add(normTok)
  }

  return extracted.slice(0, 14)
}

function countRealMetrics(resumeText: string): number {
  // Игнорируем даты вроде 2016–2020 и стаж ("более 4 лет", "3 года")
  const cleaned = resumeText
    .replace(/\b(?:19|20)\d{2}\b/g, ' ')
    .replace(/\b\d+\+?\s*(?:лет|год[ао]?в?|месяц[ае]?в?|years?|months?)\b/gi, ' ')

  const metricPatterns = [
    /[+-]?\d+(?:[.,]\d+)?\s*%/g,
    /(?:в\s+)?\d+(?:[.,]\d+)?\s*(?:раз[а]?|[xх])\b/gi,
    /\d+(?:[.,\s]\d+)*\s*(?:₽|руб\.?|тыс\.?|млн|млрд|\$|€|k|m|мс|сек|мин|час(?:а|ов)?|дн(?:я|ей)?|нед|пользовател|клиент|проект|экран|компонент|задач|заяв|лид)/gi,
  ]

  const matches = new Set<string>()
  for (const regex of metricPatterns) {
    const found = cleaned.match(regex)
    if (found) found.forEach(m => matches.add(m.trim().toLowerCase()))
  }
  return matches.size
}

export function analyzeResume(resumeText: string, vacancyText: string): AnalysisResult {
  const trimmed = resumeText.trim()
  const normResume = normalize(trimmed)
  const words = normResume ? normResume.split(/\s+/).filter(Boolean) : []
  const wordCount = words.length
  const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean)

  // --- 1. СТРУКТУРА (0–100) ---
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)
  const hasPhoneOrLink = /(\+?\d[\d\s()-]{8,}|t\.me\/|github\.com|behance\.net|linkedin\.com|https?:\/\/)/i.test(trimmed)
  const hasSummary = /(о себе|профиль|summary|about)/i.test(trimmed)
  const hasExperience = /(опыт работы|опыт|experience)/i.test(trimmed)
  const hasSkillsSection = /(навыки|стек|технологии|skills)/i.test(trimmed)
  const hasEducation = /(образование|университет|институт|бакалавр|магистр|education|вшэ|дгту|мгу)/i.test(trimmed)

  let structureScore = 0
  if (hasEmail) structureScore += 15
  if (hasPhoneOrLink) structureScore += 10
  if (hasSummary) structureScore += 20
  if (hasExperience) structureScore += 25
  if (hasSkillsSection) structureScore += 15
  if (hasEducation) structureScore += 15

  // --- 2. СОДЕРЖАНИЕ (0–100) ---
  const metricsCount = countRealMetrics(trimmed)
  const metricsPoints = metricsCount >= 3 ? 35 : metricsCount === 2 ? 25 : metricsCount === 1 ? 15 : 0

  const uniqueVerbs = new Set(ACTION_VERBS.filter(v => normResume.includes(v)))
  const verbPoints = Math.min(25, uniqueVerbs.size * 5)

  let lengthPoints = 0
  if (wordCount >= 110 && wordCount <= 550) lengthPoints = 25
  else if (wordCount >= 70 && wordCount < 110) lengthPoints = 18
  else if (wordCount > 550 && wordCount <= 750) lengthPoints = 18
  else if (wordCount >= 35) lengthPoints = 10

  const detectedResumeSkills = SKILL_DICTIONARY.filter(s =>
    s.patterns.some(p => containsPattern(normResume, p))
  )
  const skillsPoints = Math.min(15, detectedResumeSkills.length * 3)

  const contentScore = Math.min(100, metricsPoints + verbPoints + lengthPoints + skillsPoints)

  // --- 3. ЯСНОСТЬ (0–100) ---
  const sentences = trimmed
    .split(/[.!?\n]+/)
    .map(s => s.trim())
    .filter(s => s.split(/\s+/).length >= 3)

  const avgSentenceWords = sentences.length
    ? sentences.reduce((acc, s) => acc + s.split(/\s+/).length, 0) / sentences.length
    : 0

  let sentencePoints = 0
  if (avgSentenceWords >= 6 && avgSentenceWords <= 20) sentencePoints = 35
  else if (avgSentenceWords > 20 && avgSentenceWords <= 27) sentencePoints = 24
  else if (avgSentenceWords > 0) sentencePoints = 15

  const shortLines = lines.filter(l => l.length <= 160).length
  const structureReadabilityPoints = lines.length >= 8 && shortLines / Math.max(1, lines.length) >= 0.7 ? 30 : lines.length >= 4 ? 20 : 10

  const clichesFound = WEAK_PHRASES.filter(p => normResume.includes(p))
  const clichePoints = Math.max(0, 20 - clichesFound.length * 7)

  const hasPlaceholders = /\[[^\]]{2,40}\]/.test(trimmed)
  const placeholderPoints = hasPlaceholders ? 0 : 15

  const clarityScore = wordCount === 0
    ? 0
    : Math.min(100, sentencePoints + structureReadabilityPoints + clichePoints + placeholderPoints)

  // --- 4. MATCH SCORE (0–100 | null) ---
  const vacancySkills = extractVacancySkills(vacancyText)
  const found: string[] = []
  const missing: string[] = []

  for (const skill of vacancySkills) {
    if (skill.patterns.some(p => containsPattern(normResume, p))) {
      found.push(skill.label)
    } else {
      missing.push(skill.label)
    }
  }

  const matchScore = vacancySkills.length > 0
    ? Math.round((found.length / vacancySkills.length) * 100)
    : null

  const matchCaption =
    matchScore === null
      ? 'Добавьте требования вакансии, чтобы сравнить навыки'
      : matchScore >= 80
        ? 'Высокое совпадение с требованиями роли'
        : matchScore >= 55
          ? 'Хорошая база — стоит добрать недостающие навыки'
          : 'Низкое совпадение: адаптируйте резюме под эту вакансию'

  // --- ИТОГОВЫЙ OVERALL SCORE ---
  const overallScore =
    matchScore !== null
      ? Math.round(structureScore * 0.2 + contentScore * 0.35 + clarityScore * 0.2 + matchScore * 0.25)
      : Math.round(structureScore * 0.25 + contentScore * 0.45 + clarityScore * 0.3)

  const verdict =
    overallScore >= 85
      ? 'Сильное резюме'
      : overallScore >= 70
        ? 'Хорошее резюме'
        : overallScore >= 50
          ? 'Нужны доработки'
          : 'Слабая основа'

  const summaryText =
    overallScore >= 85
      ? 'Резюме хорошо структурировано и убедительно отвечает требованиям вакансии.'
      : overallScore >= 70
        ? 'Сильная основа. Несколько точечных правок — и вы выделитесь среди кандидатов.'
        : 'Есть заметные пробелы по метрикам или навыкам из вакансии — начните с рекомендаций ниже.'

  // --- ДИНАМИЧЕСКИЕ РЕКОМЕНДАЦИИ ---
  const recommendations: Recommendation[] = []

  if (hasPlaceholders) {
    recommendations.push({
      id: 'replace-placeholder',
      title: 'Замените шаблон на реальные цифры',
      text: 'В тексте остались квадратные скобки вроде [X%]. Укажите настоящие показатели, чтобы поднять оценку ясности и содержания.',
      tag: 'Срочно',
      impact: '+6 баллов',
      estimatedGain: 6,
      kind: 'high',
      buttonLabel: 'Перейти к тексту',
      action: { type: 'focus-editor' },
    })
  }

  if (metricsCount < 2) {
    const potentialGain = Math.round(((35 - metricsPoints) * 0.35))
    recommendations.push({
      id: 'add-metrics',
      title: 'Добавьте измеримые результаты',
      text:
        metricsCount === 0
          ? 'В опыте работы не найдено цифр-результатов. Покажите рост конверсии, ускорение процессов или объём задач.'
          : 'Найдена всего 1 метрика. Добавьте ещё 1–2 конкретных показателя (%, разы, деньги или экономию времени).',
      tag: 'Высокий приоритет',
      impact: `+${Math.max(4, potentialGain)} баллов`,
      estimatedGain: Math.max(4, potentialGain),
      kind: 'high',
      buttonLabel: 'Вставить шаблон метрики',
      action: { type: 'insert-metric' },
    })
  }

  if (missing.length > 0 && vacancySkills.length > 0) {
    const topMissing = missing.slice(0, 2)
    const gainPerSkill = (100 / vacancySkills.length) * 0.25
    const estimatedGain = Math.max(3, Math.round(gainPerSkill * topMissing.length))
    recommendations.push({
      id: 'add-missing-skills',
      title: `Упомяните: ${topMissing.join(', ')}`,
      text: 'Эти требования есть в целевой вакансии, но не найдены в резюме. Добавьте их, если реально владеете этими навыками.',
      tag: 'Релевантность',
      impact: `+${estimatedGain} баллов`,
      estimatedGain,
      kind: missing.length >= 3 ? 'high' : 'medium',
      buttonLabel: 'Добавить в резюме',
      action: { type: 'insert-skills', skills: topMissing },
    })
  }

  if (!hasSummary) {
    recommendations.push({
      id: 'add-summary',
      title: 'Добавьте раздел «О себе»',
      text: 'Короткий блок в 2–3 предложения в начале резюме помогает рекрутеру сразу понять вашу специализацию.',
      tag: 'Структура',
      impact: '+4 балла',
      estimatedGain: 4,
      kind: 'medium',
      buttonLabel: 'Добавить раздел',
      action: { type: 'insert-summary' },
    })
  }

  if (clichesFound.length > 0) {
    recommendations.push({
      id: 'remove-cliches',
      title: 'Уберите общие формулировки',
      text: `Обнаружены слабые обороты («${clichesFound[0].trim()}...»). Замените их на конкретные действия и вашу зону ответственности.`,
      tag: 'Ясность',
      impact: '+3 балла',
      estimatedGain: 3,
      kind: 'low',
      buttonLabel: 'Отредактировать',
      action: { type: 'focus-editor' },
    })
  }

  if (wordCount < 90) {
    recommendations.push({
      id: 'expand-experience',
      title: 'Раскройте опыт подробнее',
      text: `Сейчас в резюме ${wordCount} слов — этого мало для полноценной оценки. Опишите задачи, стек и вклад в проекты.`,
      tag: 'Содержание',
      impact: '+5 баллов',
      estimatedGain: 5,
      kind: 'medium',
      buttonLabel: 'Дополнить резюме',
      action: { type: 'focus-editor' },
    })
  }

  recommendations.sort((a, b) => b.estimatedGain - a.estimatedGain)

  return {
    overallScore,
    verdict,
    summaryText,
    breakdown: {
      structure: structureScore,
      content: contentScore,
      clarity: clarityScore,
    },
    match: {
      score: matchScore,
      found,
      missing,
      caption: matchCaption,
    },
    stats: {
      wordCount,
      metricsCount,
      hasPlaceholders,
      clichesFound,
    },
    recommendations: recommendations.slice(0, 4),
  }
}