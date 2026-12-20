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

// Словарь навыков с поддержкой синонимов (RU + EN)
const SKILL_DICTIONARY: SkillEntry[] = [
  // Дизайн и продукт
  { label: 'Figma', patterns: ['figma', 'фигм'] },
  { label: 'UX Research', patterns: ['ux research', 'ux-исследован', 'ux исследован', 'пользовательские исследован', 'пользовательских исследован', 'глубинные интервью', 'глубинных интервью', 'юзабилити'] },
  { label: 'UI Design', patterns: ['ui design', 'ui-дизайн', 'ui дизайн', 'ui-макет', 'интерфейс'] },
  { label: 'Прототипирование', patterns: ['прототипирован', 'прототип', 'prototyping', 'wirefram', 'вайрфрейм'] },
  { label: 'Дизайн-системы', patterns: ['дизайн-систем', 'дизайн систем', 'design system'] },
  { label: 'A/B-тестирование', patterns: ['a/b', 'ab-тест', 'ab тест', 'а/б-тест', 'а/б тест', 'сплит-тест'] },
  { label: 'Продуктовая аналитика', patterns: ['продуктовая аналитик', 'продуктовой аналитик', 'продуктовую аналитик', 'продуктов аналитик', 'product analytics', 'метрик продукт', 'amplitude', 'mixpanel'] },
  { label: 'User Flow', patterns: ['user flow', 'пользовательские сценар', 'пользовательских сценар', 'cjm', 'customer journey'] },
  { label: 'Auto Layout', patterns: ['auto layout', 'автолейаут'] },
  { label: 'CustDev', patterns: ['custdev', 'кастдев', 'customer development'] },
  { label: 'Adobe Photoshop', patterns: ['photoshop', 'фотошоп'] },

  // Data Science & Classic ML
  { label: 'Python', patterns: ['python', 'питон'] },
  { label: 'SQL', patterns: ['sql', 'postgresql', 'postgres', 'mysql', 'tsql', 'pl/sql'] },
  { label: 'Pandas', patterns: ['pandas'] },
  { label: 'NumPy', patterns: ['numpy'] },
  { label: 'Polars', patterns: ['polars'] },
  { label: 'Jupyter', patterns: ['jupyter', 'jupyterhub', 'jupyter notebook'] },
  { label: 'Matplotlib / Seaborn', patterns: ['matplotlib', 'seaborn', 'plotly'] },
  { label: 'scikit-learn', patterns: ['scikit-learn', 'sklearn'] },
  { label: 'XGBoost', patterns: ['xgboost'] },
  { label: 'LightGBM', patterns: ['lightgbm'] },
  { label: 'CatBoost', patterns: ['catboost'] },
  { label: 'Machine Learning', patterns: ['machine learning', 'машинное обучен', 'машинного обучен', 'машинном обучен', 'классического ml', 'классическом ml', 'classic ml', 'ml'] },
  { label: 'Feature Engineering', patterns: ['feature engineering', 'инжиниринг признак', 'отбор признак'] },
  { label: 'EDA', patterns: ['eda', 'разведочный анализ', 'разведочного анализ'] },
  { label: 'PyTorch', patterns: ['pytorch'] },
  { label: 'TensorFlow', patterns: ['tensorflow', 'keras'] },
  { label: 'Computer Vision', patterns: ['computer vision', 'компьютерное зрен', 'компьютерного зрен', 'opencv', 'сегментац'] },
  { label: 'NLP', patterns: ['nlp', 'обработка естественного язык', 'обработки естественного язык', 'llm', 'transformers'] },
  { label: 'PySpark / Spark', patterns: ['pyspark', 'spark'] },
  { label: 'Airflow', patterns: ['airflow'] },
  { label: 'MLflow', patterns: ['mlflow'] },
  { label: 'MLOps', patterns: ['mlops'] },
  { label: 'ClickHouse', patterns: ['clickhouse'] },
  { label: 'Power BI', patterns: ['power bi', 'powerbi'] },
  { label: 'Tableau', patterns: ['tableau'] },
  { label: 'Excel', patterns: ['excel'] },

  // Разработка и инфраструктура
  { label: 'Java', patterns: ['java'] },
  { label: 'C++', patterns: ['c++'] },
  { label: 'Go', patterns: ['golang'] },
  { label: 'TypeScript', patterns: ['typescript', 'ts'] },
  { label: 'JavaScript', patterns: ['javascript', 'js'] },
  { label: 'React', patterns: ['react'] },
  { label: 'HTML / CSS', patterns: ['html', 'css'] },
  { label: 'FastAPI', patterns: ['fastapi'] },
  { label: 'Django', patterns: ['django'] },
  { label: 'Flask', patterns: ['flask'] },
  { label: 'REST API', patterns: ['rest api', 'restful'] },
  { label: 'GraphQL', patterns: ['graphql'] },
  { label: 'Git', patterns: ['git', 'github', 'gitlab'] },
  { label: 'Docker', patterns: ['docker', 'докер'] },
  { label: 'Kubernetes', patterns: ['kubernetes', 'k8s'] },
  { label: 'Linux', patterns: ['linux', 'bash'] },
  { label: 'Kafka', patterns: ['kafka'] },
  { label: 'Redis', patterns: ['redis'] },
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

// Метрики оценки качества моделей, методы валидации и аналитические коэффициенты —
// это теоретические понятия, а не самостоятельные hard-skill теги в списке навыков.
const METRIC_AND_CONCEPT_TERMS = new Set([
  'accuracy', 'precision', 'recall', 'f1', 'f1-score', 'f-score',
  'roc', 'auc', 'roc-auc', 'auc-roc', 'pr-auc', 'ap', 'map',
  'rmse', 'mae', 'mse', 'mape', 'smape', 'r2', 'r^2', 'logloss', 'log-loss',
  'gini', 'iou', 'dice', 'bleu', 'rouge', 'ndcg', 'mrr', 'perplexity',
  'ks', 'psi', 'csi', 'ctr', 'cr', 'ltv', 'arpu', 'cac', 'roi', 'kpi', 'sla', 'slo',
  'train', 'test', 'val', 'valid', 'validation', 'split', 'train/test',
  'cross-validation', 'kfold', 'k-fold', 'holdout', 'overfitting', 'underfitting',
  'offline', 'online', 'offline/online',
])

const STOP_EN_WORDS = new Set([
  'and', 'the', 'for', 'with', 'from', 'that', 'this', 'have', 'will', 'your',
  'years', 'year', 'experience', 'team', 'work', 'senior', 'middle', 'junior',
  'intern', 'internship', 'product', 'designer', 'manager', 'developer', 'engineer',
  'analyst', 'scientist', 'lead', 'b2b', 'b2c', 'saas', 'classic', 'classical',
  'end-2-end', 'end-to-end', 'e2e', 'telegram', 'remote', 'hybrid', 'office',
  'full-time', 'part-time', 'hr', 'it', 'cv', 'ml', 'ai', 'dl', 'ds',
  'data', 'science', 'model', 'models', 'metric', 'metrics',
  'feature', 'features', 'engineering', 'analysis', 'analytics',
  'design', 'system', 'systems', 'research', 'solution', 'solutions',
  'pipeline', 'pipelines', 'production', 'project', 'projects', 'business',
  'user', 'users', 'english', 'upper', 'intermediate', 'advanced', 'basic',
  'strong', 'good', 'nice', 'plus', 'must', 'soft', 'hard', 'skills', 'skill',
  'stack', 'tech', 'october', 'november', 'december', 'january', 'february',
  'march', 'april', 'may', 'june', 'july', 'august', 'september', 'telegraph',
])

const GENERIC_RU_PREFIXES = [
  'опыт', 'знание', 'знания', 'умение', 'навык', 'высшее', 'работа', 'желательно',
  'будет плюсом', 'ищем', 'требуется', 'обязательно', 'от ', 'до ', 'более',
  'понимание', 'готовность', 'обучение', 'уверенное', 'владение', 'способность',
  'базовые', 'основы', 'метрик', 'метод', 'выбор', 'сбор', 'улучшение',
  'составление', 'пиши', 'длительность', 'формат', 'график',
]

const NON_SKILL_RU_SUBSTRINGS = [
  'метрик', 'валидац', 'пониман', 'готовност', 'обучен', 'рекрутер',
  'стажировк', 'часов', 'недел', 'месяц', 'курс', 'очной', 'телеграм', 'telegram',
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

function isNonSkillToken(rawToken: string): boolean {
  const normTok = normalize(rawToken)
  if (normTok.length < 2) return true
  if (STOP_EN_WORDS.has(normTok) || METRIC_AND_CONCEPT_TERMS.has(normTok)) return true

  // Проверяем составные токены через "/" или "-" (например, train/test, offline/online, ROC-AUC, end-2-end)
  const parts = normTok.split(/[/-]/).filter(Boolean)
  if (parts.length > 1) {
    const allNonSkills = parts.every(
      p => STOP_EN_WORDS.has(p) || METRIC_AND_CONCEPT_TERMS.has(p) || /^\d+$/.test(p)
    )
    if (allNonSkills) return true
  }

  return false
}

function sanitizeForFallback(vacancyText: string): string {
  return vacancyText
    // Убираем ссылки, email и @username рекрутеров
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\bt\.me\/\S+/gi, ' ')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, ' ')
    .replace(/@[a-z0-9_.-]+/gi, ' ')
    // Убираем перечисления метрик качества и методов валидации, чтобы не принимать их за hard skills
    .replace(
      /(?:понимание\s+)?(?:основных\s+)?метрик[а-я]*(?:\s+(?:качества|оценки|модел[а-я]*|ml|обучения|бизнеса|классификации|регрессии)){0,3}\s*[:—-][^;\n.]+/gi,
      ' '
    )
    .replace(/(?:метод[а-я]*|способов)\s+валидации\s*[:—-][^;\n.]+/gi, ' ')
    .replace(/выбор\s+offline\/online\s+метрик/gi, ' ')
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

  const sanitizedText = sanitizeForFallback(vacancyText)

  // 2. Fallback: извлекаем перечисления после "Важно:", "Требования:", "Стек:" и т.п.
  const cueMatch = sanitizedText.match(
    /(?:важно|требования|навыки|стек|инструменты|requirements|skills|stack)\s*[:—-]\s*([^\n]+(?:\n[^\n]+)?)/i
  )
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
      if (NON_SKILL_RU_SUBSTRINGS.some(sub => normItem.includes(sub))) continue
      if (isNonSkillToken(item)) continue
      if (Array.from(coveredTokens).some(tok => normItem.includes(tok) || tok.includes(normItem))) continue

      const stem = normItem
        .split(' ')
        .map(w => (/[а-я]/.test(w) && w.length >= 6 ? w.slice(0, -2) : w))
        .join(' ')

      extracted.push({ label: item, patterns: [normItem, stem] })
      coveredTokens.add(normItem)
    }
  }

  // 3. Fallback: подхватываем незнакомые англоязычные техинструменты (например, Snowflake, GraphQL, dbt),
  // игнорируя метрики ML, общие английские слова и несобственные существительные в нижнем регистре.
  const latinTokens = sanitizedText.match(/\b[A-Za-z][A-Za-z0-9.+#/-]{1,18}\b/g) ?? []
  for (const token of latinTokens) {
    if (isNonSkillToken(token)) continue
    // Неизвестный латинский токен вне словаря должен выглядеть как название инструмента
    // (содержать заглавную букву или спецсимвол вроде +, #, .), чтобы не ловить обычные слова
    const looksLikeToolName = /[A-Z+#.]/.test(token)
    if (!looksLikeToolName) continue

    const normTok = normalize(token)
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
  const hasExperience = /(опыт работы|опыт|проекты|experience)/i.test(trimmed)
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
  const structureReadabilityPoints =
    lines.length >= 8 && shortLines / Math.max(1, lines.length) >= 0.7 ? 30 : lines.length >= 4 ? 20 : 10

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
    const potentialGain = Math.round((35 - metricsPoints) * 0.35)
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
