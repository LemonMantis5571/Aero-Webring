import fs from 'node:fs'
import path from 'node:path'

const webringPath = path.resolve(process.cwd(), 'public', 'webring.json')
const checkLive = process.argv.includes('--live')

function fail(msg) {
  console.error(`❌ ${msg}`)
  process.exitCode = 1
}

let data
try {
  const raw = fs.readFileSync(webringPath, 'utf8')
  data = JSON.parse(raw)
} catch (err) {
  fail(`Failed to read/parse public/webring.json: ${err.message}`)
  process.exit(1)
}

if (!data || typeof data !== 'object' || !Array.isArray(data.members)) {
  fail('public/webring.json must contain a "members" array.')
  process.exit(1)
}

if (data.members.length === 0) {
  fail('public/webring.json must contain at least one member.')
}

const slugs = new Set()
const urls = new Set()

for (const [index, member] of data.members.entries()) {
  const label = `members[${index}] (${member?.slug || 'unknown'})`

  if (!member.slug || !/^[a-z0-9-]+$/.test(member.slug)) {
    fail(`${label}: slug must be lowercase alphanumeric with hyphens only.`)
  } else if (slugs.has(member.slug)) {
    fail(`${label}: duplicate slug "${member.slug}".`)
  } else {
    slugs.add(member.slug)
  }

  if (!member.name || typeof member.name !== 'string') {
    fail(`${label}: missing valid "name".`)
  }

  if (!member.owner || typeof member.owner !== 'string') {
    fail(`${label}: missing valid "owner".`)
  }

  if (!member.description || typeof member.description !== 'string') {
    fail(`${label}: missing valid "description".`)
  }

  try {
    const parsed = new URL(member.url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      fail(`${label}: URL must use http or https.`)
    }
    const normalized = parsed.href.replace(/\/+$/, '').toLowerCase()
    if (urls.has(normalized)) {
      fail(`${label}: duplicate URL "${member.url}".`)
    }
    urls.add(normalized)
  } catch {
    fail(`${label}: invalid URL "${member.url}".`)
  }

  if (member.tags && !Array.isArray(member.tags)) {
    fail(`${label}: "tags" must be an array of strings.`)
  }
}

if (checkLive && process.exitCode !== 1) {
  console.log(`Checking live reachability for ${data.members.length} webring sites...`)
  for (const member of data.members) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 10000)
      const res = await fetch(member.url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'Aero-Webring-HealthCheck/1.0' },
      })
      clearTimeout(timer)
      if (res.ok) {
        console.log(`✅ ${member.slug} (${member.url}) -> HTTP ${res.status}`)
      } else {
        console.warn(`⚠️ ${member.slug} (${member.url}) -> HTTP ${res.status}`)
      }
    } catch (err) {
      console.warn(`⚠️ ${member.slug} (${member.url}) -> unreachable (${err.message})`)
    }
  }
}

if (process.exitCode !== 1) {
  console.log(`✅ public/webring.json is valid (${data.members.length} members).`)
}
