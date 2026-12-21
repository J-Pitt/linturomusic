const { DynamoDBClient } = require('@aws-sdk/client-dynamodb')
const { createHmac } = require('node:crypto')
const { isIP } = require('node:net')
const {
  DynamoDBDocumentClient,
  PutCommand,
  UpdateCommand,
  GetCommand,
} = require('@aws-sdk/lib-dynamodb')

const ddb = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: process.env.AWS_REGION || 'us-west-2' })
)
const TABLE = process.env.STATS_TABLE || 'linturo-stats'
const ID_RE = /^[a-zA-Z0-9_-]{1,64}$/

function bad(message) {
  const err = new Error(message)
  err.statusCode = 400
  return err
}

function cleanTitle(title) {
  return String(title || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

async function ensureItem() {
  try {
    await ddb.send(
      new PutCommand({
        TableName: TABLE,
        Item: {
          pk: 'site',
          visits: 0,
          days: {},
          mixes: {},
          videos: {},
          titles: {},
        },
        ConditionExpression: 'attribute_not_exists(pk)',
      })
    )
  } catch (err) {
    if (err.name !== 'ConditionalCheckFailedException') throw err
  }
}

// Only persist keyed digests for the networks the admin explicitly filters.
function exclusionKey(ip) {
  const secret = process.env.AUTH_JWT_SECRET || process.env.LIVE_HOST_KEY
  if (!secret || !isIP(ip)) return null
  return { pk: `exclude:${createHmac('sha256', secret).update(`stats:${ip}`).digest('hex')}` }
}

async function exclusion(ip) {
  const Key = exclusionKey(ip)
  if (!Key) return null
  const { Item } = await ddb.send(new GetCommand({ TableName: TABLE, Key, ConsistentRead: true }))
  return Item?.excluded === true
}

async function setExclusion(ip, excluded) {
  const key = exclusionKey(ip)
  if (!key || typeof excluded !== 'boolean') throw bad('IP filtering unavailable')
  await ddb.send(new PutCommand({ TableName: TABLE, Item: { ...key, excluded } }))
}

function trafficSource(host) {
  if (!host) return 'Direct / unknown'
  if (/(^|\.)(instagram|facebook|tiktok|reddit|twitter|x)\.com$|^t\.co$/.test(host)) return 'Social'
  if (/(^|\.)(google|bing|duckduckgo)\.com$/.test(host)) return 'Search'
  if (/(^|\.)(youtube|soundcloud|spotify)\.com$|^youtu\.be$/.test(host)) return 'Music & video'
  if (/(^|\.)linturo(designs)?\.com$/.test(host)) return 'Linturo'
  return 'Other sites'
}

function audience(ip, ua, referrer, landing) {
  const device = /ipad|tablet|android(?!.*mobile)/i.test(ua) ? 'Tablet'
    : /mobile|iphone|ipod/i.test(ua) ? 'Mobile' : ua ? 'Desktop' : 'Unknown'
  const browser = /edg(e|a|ios)?\//i.test(ua) ? 'Edge'
    : /firefox|fxios/i.test(ua) ? 'Firefox' : /opr\//i.test(ua) ? 'Opera'
    : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : 'Other'
  const page = ['/', '/live', '/about', '/contact', '/clips', '/dub', '/sets', '/zoe', '/promo', '/beats', '/beatport', '/trap']
    .includes(landing) ? landing : 'Other'
  const country = isIP(ip) ? require('geoip-country').lookup(ip)?.name : null
  return { device, browser, country: country || 'Unknown', source: trafficSource(String(referrer || '').slice(0, 253)), page }
}

async function hitStat({ kind, id, title, newBrowser, seconds: secondsIn, referrer, landing }, ip, ua) {
  if (/bot\b|spider|crawler|facebookexternalhit|preview/i.test(ua) || await exclusion(ip)) {
    return { ok: true, excluded: true }
  }
  await ensureItem()
  const now = new Date().toISOString()

  if (kind === 'visit') {
    const day = now.slice(0, 10)
    const names = { '#day': day }
    const values = { ':one': 1, ':zero': 0, ':now': now }
    let expr = 'ADD visits :one'
    if (newBrowser === true) expr += ', uniques :one'
    for (const [dimension, label] of Object.entries(audience(ip, ua, referrer, landing))) {
      names[`#${dimension}`] = `${dimension}:${label}`
      expr += `, #${dimension} :one`
    }
    expr += ' SET updatedAt = :now, days.#day = if_not_exists(days.#day, :zero) + :one'
    await ddb.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { pk: 'site' },
        UpdateExpression: expr,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      })
    )
    return { ok: true }
  }

  if (kind === 'time') {
    let seconds = Math.round(Number(secondsIn) || 0)
    if (!Number.isFinite(seconds) || seconds <= 0) return { ok: true }
    seconds = Math.min(90, seconds)
    await ddb.send(
      new UpdateCommand({
        TableName: TABLE,
        Key: { pk: 'site' },
        UpdateExpression: 'ADD timeSec :sec SET updatedAt = :now',
        ExpressionAttributeValues: { ':sec': seconds, ':now': now },
      })
    )
    return { ok: true }
  }

  if (kind !== 'mix' && kind !== 'video') throw bad('Unknown stat')
  const statId = String(id || '')
  if (!ID_RE.test(statId)) throw bad('Invalid id')

  const bucket = kind === 'mix' ? 'mixes' : 'videos'
  const names = {
    '#id': statId,
    '#bucket': bucket,
  }
  const values = { ':one': 1, ':zero': 0, ':now': now }
  let expr = 'SET #bucket.#id = if_not_exists(#bucket.#id, :zero) + :one, updatedAt = :now'
  const clean = cleanTitle(title)
  if (clean) {
    names['#titleKey'] = `${kind}:${statId}`
    values[':title'] = clean
    expr += ', titles.#titleKey = :title'
  }

  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: { pk: 'site' },
      UpdateExpression: expr,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    })
  )
  return { ok: true }
}

function sumPlays(map) {
  return Object.values(map || {}).reduce((total, n) => total + (Number(n) || 0), 0)
}

function rows(map, titles, kind) {
  return Object.entries(map || {})
    .map(([id, plays]) => ({
      id,
      title: titles?.[`${kind}:${id}`] || id,
      plays: Number(plays) || 0,
    }))
    .sort((a, b) => b.plays - a.plays || a.title.localeCompare(b.title))
}

async function getStats(ip) {
  await ensureItem()
  const [res, excluded] = await Promise.all([
    ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: 'site' } })),
    exclusion(ip),
  ])
  const item = res.Item || {}
  const days = Object.entries(item.days || {})
    .map(([date, count]) => ({ date, count: Number(count) || 0 }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 90)

  function breakdown(dimension) {
    return Object.entries(item)
      .filter(([key]) => key.startsWith(`${dimension}:`))
      .map(([key, count]) => ({ name: key.slice(dimension.length + 1), count }))
      .sort((a, b) => b.count - a.count)
  }

  const visits = Number(item.visits) || 0
  const timeSec = Number(item.timeSec) || 0
  return {
    excluded,
    devices: breakdown('device'),
    countries: breakdown('country'),
    browsers: breakdown('browser'),
    sources: breakdown('source'),
    landings: breakdown('page'),
    visits,
    uniques: Number(item.uniques) || 0,
    timeSec,
    avgTimeSec: visits ? Math.round(timeSec / visits) : 0,
    videoPlays: sumPlays(item.videos),
    mixPlays: sumPlays(item.mixes),
    days,
    mixes: rows(item.mixes, item.titles, 'mix'),
    videos: rows(item.videos, item.titles, 'video'),
    updatedAt: item.updatedAt || null,
  }
}

module.exports = { hitStat, getStats, setExclusion }
