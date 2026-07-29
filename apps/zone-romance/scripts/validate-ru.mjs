#!/usr/bin/env node
/** Russian text hygiene for story + UI copy. */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const errors = []

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(json|tsx|ts)$/.test(name)) out.push(p)
  }
  return out
}

const BANNED = [
  [/сновь/gi, 'сновь → снов'],
  [/Настояще\./g, 'Настояще → Настоящее'],
  [/пахнет Зоны/g, 'пахнет Зоны → пахнет Зоной / по-зоновски'],
  [/Мы строим оба\./g, 'Мы строим оба → Мы оба строим'],
  [/наружность Бездны/gi, 'наружность Бездны → склон / внешняя часть'],
]

function checkText(text, where) {
  if (typeof text !== 'string') return
  if (/[\u200B-\u200D\uFEFF]/.test(text)) errors.push(`${where}: zero-width chars`)
  if (/  +/.test(text)) errors.push(`${where}: double spaces`)
  if (/\{\{/.test(text)) errors.push(`${where}: double {{ — broken interpolate token`)
  if (/\{g:[^}]*\}\}/.test(text) || /\{nick\}\}/.test(text)) {
    errors.push(`${where}: extra }} after token`)
  }
  if (/\{nick(?!\})/.test(text)) errors.push(`${where}: unclosed {nick`)
  if (/[а-яА-ЯёЁ]"|"[а-яА-ЯёЁ]/.test(text) && /"/.test(text)) {
    // allow code; flag straight quotes adjacent to Cyrillic
    if (!where.endsWith('.ts') && !where.endsWith('.tsx')) {
      errors.push(`${where}: straight quotes near Cyrillic — use «ёлочки»`)
    }
  }
  if (/\s[.,;:!?]/.test(text) && !/\.\.\./.test(text)) {
    // allow ellipsis patterns; flag real "word ."
    if (/\S\s+[.,;:!?]/.test(text.replace(/\.\.\./g, '…'))) {
      errors.push(`${where}: space before punctuation`)
    }
  }
  // Latin/Cyrillic homoglyph mix inside a word (basic)
  if (/[а-яА-ЯёЁ][a-zA-Z]|[a-zA-Z][а-яА-ЯёЁ]/.test(text.replace(/\{[^}]+\}/g, '').replace(/https?:\/\/\S+/g, ''))) {
    // allow known Latin tokens in story
    const cleaned = text
      .replace(/\b(VPN|Discord|Arch|Linux|Bobr|Tower|wake|up|dualboot|ok|OK|S9|S10|TF|РКН|Děkuji|Ahoj|Ty|jsi|nový|Já|jsem|tu|Jednou|Enter)\b/g, '')
      .replace(/\{[^}]+\}/g, '')
    if (/[а-яА-ЯёЁ][a-zA-Z]|[a-zA-Z][а-яА-ЯёЁ]/.test(cleaned)) {
      errors.push(`${where}: possible Latin/Cyrillic mix`)
    }
  }
  for (const [re, msg] of BANNED) {
    if (re.test(text)) errors.push(`${where}: ${msg}`)
  }
  // gender tokens: allow empty segments for suffixes e.g. {g:|а|о}
  const badG = text.match(/\{g:[^}]*\}/g) || []
  for (const t of badG) {
    if (!/^\{g:([^|}]*)\|([^|}]*)(?:\|([^}]*))?\}$/.test(t)) {
      errors.push(`${where}: bad gender token ${t}`)
    }
  }
}

function scanJson(file) {
  const rel = file.slice(root.length + 1)
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const visit = (obj, path) => {
    if (typeof obj === 'string') checkText(obj, `${rel}:${path}`)
    else if (Array.isArray(obj)) obj.forEach((v, i) => visit(v, `${path}[${i}]`))
    else if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) visit(v, `${path}.${k}`)
    }
  }
  visit(data, '')
}

for (const f of walk(join(root, 'public/story'))) {
  if (f.includes('/deferred/')) continue
  scanJson(f)
}
scanJson(join(root, 'public/data/cast.json'))

if (errors.length) {
  console.error('validate:ru FAILED')
  for (const e of errors.slice(0, 80)) console.error(' -', e)
  if (errors.length > 80) console.error(` … and ${errors.length - 80} more`)
  process.exit(1)
}
console.log('validate:ru OK')
