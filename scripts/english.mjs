const ENGLISH = /\b(the|and|of|for|with|that|from|to|an|is|are|on|your|you|by|through|into|it|its|this|when|which|or|as|at|any|all|every|using|without|runs?|use|build|based|in|a|not|no|across|via|between|per)\b/gi
const UNMISTAKABLE = /\b(the|and|of|for|with|that|from|to|an|is|are|on|your|you|by|through|into|its?|this|when|which|or|in|any|every|using|without|across)\b/i
const FOREIGN = /\b(und|der|die|das|dem|den|im|aus|nach|oder|mit|von|ein|eine|einen|auf|ist|nicht|zur|zum|para|uma|um|em|que|el|los|las|del|una|con|en|es|se|su|sus|y|et|le|la|les|pour|des|une|dans|avec|sur|du|aux|pas|ao|na|nos|nas|dos|das|sob|por|seu|sua|ou|di|il|che|della|dei|gli|nel|dla|jest|oraz|och|med|att|som|yang|dan|untuk|dengan|dari|dalam|bahasa|ke|tidak|ini|ve|bir|ile|da|de|cho|trong|o|e|sem|mais|porque|cada|requer)\b/gi
const ACCENTED = /(?<!\p{L})\p{L}*[ãõçñłśżźćęąěščřžýůőűğışđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹßøåæáàâäéèêëíìîïóòôöúùûü]\p{L}*/giu
const OTHER_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Thai}]/u
const OTHER = OTHER_SCRIPT.source.slice(1, -1)

const PIECES = new RegExp(String.raw`(?<=[。；！？])|(?<=[.!?])\s+|\s+[|·•]\s+|｜|(?<=[${OTHER}。])\s+/\s+|\s+/\s+(?=[${OTHER}])|(?<=[${OTHER}、，；：）」])[\s:,]+(?=\p{Lu}\p{Script=Latin}+ \p{Script=Latin}+ \p{Script=Latin}+ )`, 'u')
const TRIGGERS = /^((english )?triggers?|keywords?|never|do not|don't|not for|skip)\b/i

const GARBAGE = /^[^(]*\)|src=|href=|<|badge|^[=)\]}>,;:"“'‘]|\b(npm (i|install)|npx|pip install|git clone)\b/i
const ASIDE = /^unofficial community plugin\b.*not affiliated|https?:\/\/|discord|follow us|star (us|this)|join (our|us|the)|^(news|update|announcement|note)\b/i
const NOT_ABOUT = /\?|^(i|we|you|your|my|our|already|why|when|stop|if|since|previously|or|and|but|have|found|thanks|welcome|built for|made for|this update|each one|use when|reading site)\b|^new:|\b(is not (merely|just|only)|maintained by|grew into|formerly|deprecated|archived|moved to|no longer|sped up|(previous|earlier|beta) version|that problem|template for building|fork of|readme)\b/i
const ABOUT_REPO = /^this (repo|repository|project|collection)\b/i
const REPO_KIND = /\b(skills?|plugins?|agents?|collection|library|toolkit|toolbox|framework|tools?|platform|system|app|pack|guide|os)\b/i
const KIND = { skill: /\bskills?\b/i, orca: /\borca\b/i, plugin: /\bplugins?\b/i, mcp: /\bmcp\b/i, adapter: /\badapter\b/i, mod: /\b(mod|plugin)\b/i }
const COMMON_NAMES = /^(orca|skills?|agents?|plugins?|server|tools?|claude|code|open|the|with|for)$/i

const NOT_PROSE = /^(#|\||~~~|[-*+]\s|\d+[.)]\s|={3,}|-{3,}|\[!|:::|import |export |\$ |npm |npx |pip |git clone|curl )/i
const HEADING = /^(translations?|languages?|english|read (this|in)|available in|docs?|documentation|website|demo|warning|important|tip|caution|table of contents|contents|installation|install|license|status|version|requirements?|prerequisites?|see (the|also)|click|made (by|with)|built by|by |author|download|homepage|links?|quick ?start|latest|last updated|copyright|powered by|sponsor(ed)?|support(ed)? by|inspired by)\b/i
const BLOCK_TAG = /<\/?(p|div|h\d|table|tr|details|summary|ul|ol|li|blockquote|center|hr)\b[^>]*>/gi
const ENGLISH_LINK = /(?:\[(?:[^\]]*\b)?(?:english|en)\b[^\]]*\]\(|<a[^>]+href=")(?!https?:|#)\.?\/?([^)"\s#]+\.(?:md|markdown))/i

const count = (text, pattern) => (text.match(pattern) ?? []).length
const words = text => text.match(/\p{L}[\p{L}\d'’-]*/gu) ?? []
const sentences = text => text.split(/(?<=[.!?。！？])\s+/)

const plain = markdown => (markdown ?? '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])/g, '')
  .replace(/\[([^\]]*)\](\([^)]*\)|\[[^\]]*\])/g, '$1')
  .replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—').replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\*\*|__|`/g, '')
  .replace(/(^|\s)[*_](\S)/g, '$1$2')
  .replace(/(\S)[*_](?=\s|$|[.,;:!?)])/g, '$1')
  .replace(/\s+/g, ' ')
  .trim()

const shorten = (text, max = 280) => {
  if (text.length <= max) return text

  const cut = text.slice(0, max)
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))

  return sentence > max * 0.4 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s-]+$/, '')}…`
}

export const isEnglish = text => {
  const letters = text.match(/\p{L}/gu) ?? []

  if (letters.length === 0 || letters.filter(letter => !/\p{Script=Latin}/u.test(letter)).length / letters.length > 0.1) return false

  return count(text, FOREIGN) + 1.5 * count(text, ACCENTED) <= count(text, ENGLISH)
}

const isSurelyEnglish = text => isEnglish(text) && UNMISTAKABLE.test(text)

const englishPart = text => {
  if (isEnglish(text)) return text
  // Without another script in between, the sentences of a foreign text that look English mostly are not.
  if (!OTHER_SCRIPT.test(text)) return ''

  const halves = text.split(' / ')
  const translation = halves.length === 2 && halves.find(half => !OTHER_SCRIPT.test(half) && !/[。；]/.test(half))

  if (translation && words(translation).length >= 5 && isSurelyEnglish(translation)) return translation

  return text
    .replace(/[（(【「][^（()）【】「」]*[）)】」]/g, aside => (OTHER_SCRIPT.test(aside) ? '' : /^[（(]/.test(aside) && words(aside).length >= 8 ? ` | ${aside.slice(1, -1)} | ` : aside))
    .split(PIECES)
    .map(piece => piece.replace(/^[\s|·•/]+/, '').trim().replace(/^(English|EN)\s*[:：]\s*/i, '').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim())
    .filter(piece => count(piece, /\p{Script=Latin}{2,}/gu) >= 5 && /^[\p{Lu}\d]/u.test(piece) && isSurelyEnglish(piece) && !TRIGGERS.test(piece))
    .join(' ')
}

const tidy = markdown => {
  const text = englishPart(plain(markdown)).replace(/^(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D\s|•·—–-]|\p{Script=Han})+/u, '')
  const kept = sentences(text).filter(sentence => !ASIDE.test(sentence) && !sentence.endsWith(':')).join(' ').trim()

  return shorten(kept.charAt(0).toUpperCase() + kept.slice(1))
}

const names = (text, { name }) => words(name).some(word => word.length > 3 && !COMMON_NAMES.test(word) && text.toLowerCase().includes(word.toLowerCase().slice(0, Math.max(4, word.length - 2))))
const defines = (text, entry) => names(text.split(' ').slice(0, 3).join(' '), entry) || (entry.kind ? /^an? /i.test(text) && KIND[entry.kind]?.test(sentences(text)[0]) : ABOUT_REPO.test(text) || (/^(an?|this) /i.test(text) && REPO_KIND.test(sentences(text)[0])))

export const readmeTexts = markdown => {
  const body = markdown
    .replace(/\r/g, '')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/```[\s\S]*?```/g, '\n\n')
    .replace(BLOCK_TAG, '\n\n')
    .replace(/<br[^>]*>/gi, '\n')
  const texts = []
  let sections = 0

  for (const block of body.split(/\n\s*\n/).slice(0, 40)) {
    const lines = block.split('\n').map(line => line.replace(/^\s*>\s?/, '').trim()).filter(Boolean)

    if (lines.some(line => /^#{2,}\s/.test(line)) && ++sections > 3) break

    const text = plain(lines.filter(line => !NOT_PROSE.test(line)).join(' '))

    if (text.length >= 40 && words(text).length >= 7 && !HEADING.test(text) && count(text, /[·•|]/g) <= 2 && isEnglish(text)) texts.push(text)
  }

  return texts
}

export const englishReadme = markdown => {
  const path = ENGLISH_LINK.exec(markdown)?.[1]

  return path && !/zh|cn|ja|ko/i.test(path.split('/').at(-1)) ? path : null
}

const bareName = name => name.toLowerCase().replace(/[-_.]/g, ' ').replace(/\b(orca|skills?|plugins?|claude|code|agents?|mcp|server|the|for|cc)\b/g, '').replace(/[^\p{L}\d]/gu, '')

export const isNamedAfterRepo = ({ name, repo }) => bareName(name).length >= 4 && bareName(name) === bareName(repo.split('/')[1])

// Only a repository itself has no kind.
const speaksOf = (text, entry) => (KIND[entry.kind] ?? REPO_KIND).test(text) || names(text, entry) || (entry.kind ? isNamedAfterRepo(entry) : /^(an?|the) /i.test(text))

export const needsEnglish = ({ description }) => /^no description/i.test(description) || !isEnglish(description) || words(description).length < 3

// The author's own words come first: held against 160 entries rated by hand, they fit more often than the repository's description on GitHub.
export const bestEnglish = (entry, github = '', readmes = []) => {
  const usable = (text, least) => words(text).length >= least && isSurelyEnglish(text) && !GARBAGE.test(text)
  const own = /^no description/i.test(entry.description) ? '' : tidy(entry.description)

  if (usable(own, 5) && (entry.kind || !NOT_ABOUT.test(sentences(own)[0]))) return { source: 'own', text: own }

  const about = tidy(github)

  if (usable(about, 7) && speaksOf(about, entry)) return { source: 'github', text: about }

  // Past its first paragraph a README soon turns to news and instructions, so from there on only a definition counts.
  const intro = readmes.flatMap(readme => readmeTexts(readme).map(tidy).filter((text, index) => usable(text, 7) && !NOT_ABOUT.test(sentences(text)[0]) && !(entry.kind && ABOUT_REPO.test(text)) && (index === 0 ? speaksOf(text, entry) : defines(text, entry))))[0]

  if (intro) return { source: 'readme', text: intro }
  if (usable(about, 3) && speaksOf(about, entry)) return { source: 'github', text: about }

  return usable(own, 5) ? { source: 'own', text: own } : null
}
