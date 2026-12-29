// How HyperMafia bots reason. A bot only ever uses what its own seat could know:
// public votes, chat, revealed roles, and its private role information.
const { pick, rand } = require('../util')

const ACCUSE = /\b(sus|suspicious|mafia|guilty|liar|lying|vote|kill|hang|shady|weird|quiet)\b/i
const CLEAR = /\b(innocent|trust|clear|cleared|safe|not mafia|isn'?t mafia|villager|good)\b/i
const CLAIM = /\b(?:i am|i'm|im) (?:the )?(detective|doctor)\b/i

const TEMPERS = {
  aggressive: { talk: 3, noise: 0.1, follow: 0.1 },
  passive: { talk: 1, noise: 0.04, follow: 0.3 },
  analyst: { talk: 2, noise: 0.03, follow: 0.12 }
}

const clamp = (n) => Math.max(0, Math.min(1, n))
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function createMind(game, bot) {
  // `heard` is shared by all bots, so two of them do not use the same line back to back.
  game.heard = game.heard || []
  const mind = { heard: game.heard, temper: pick(Object.keys(TEMPERS)), sus: {}, why: {}, said: new Set(), replies: 0, claimed: false }
  for (const p of game.players) if (p.id !== bot.id) mind.sus[p.id] = 0.3 + Math.random() * 0.1
  return mind
}

function nudge(mind, id, delta, reason) {
  if (mind.sus[id] === undefined) return
  if (mind.sus[id] === 0 || mind.sus[id] === 1) return // certain already
  mind.sus[id] = Math.max(0.02, Math.min(0.96, mind.sus[id] + delta))
  if (delta > 0 && reason) mind.why[id] = reason
}

const nameOf = (game, id) => game.players.find((p) => p.id === id)?.name
const alive = (game) => game.players.filter((p) => p.alive)

/** Who a message talks about, and whether it accuses or defends them. */
function readMessage(game, authorId, text) {
  const target = game.players.find((p) => p.id !== authorId && new RegExp(`(^|\\W)${escape(p.name)}(\\W|$)`, 'i').test(text))
  const claim = text.match(CLAIM)?.[1]?.toLowerCase() || null
  const tone = CLEAR.test(text) ? 'clear' : ACCUSE.test(text) ? 'accuse' : null
  return { target: target?.id || null, tone: target ? tone : null, claim }
}

/** Everyone hears a message and updates their beliefs. */
function hear(game, minds, authorId, read) {
  for (const bot of alive(game)) {
    const mind = minds[bot.id]
    if (!mind || bot.id === authorId) continue
    if (read.claim) {
      // A role claim is strong evidence, unless this bot knows it to be false.
      if (read.claim === 'detective' && bot.role === 'Detective') nudge(mind, authorId, 0.6, 'claimed my role')
      else if (read.claim === 'doctor' && bot.role === 'Doctor') nudge(mind, authorId, 0.6, 'claimed my role')
      else if (game.claims[read.claim]?.length > 1) nudge(mind, authorId, 0.1, 'made a role claim someone else also made')
      else nudge(mind, authorId, -0.2)
    }
    if (!read.target || read.target === bot.id) {
      if (read.target === bot.id && read.tone === 'accuse') nudge(mind, authorId, 0.05, 'came after me with no proof')
      continue
    }
    const trust = 1 - (mind.sus[authorId] ?? 0.4)
    const weight = read.claim === 'detective' ? 0.55 : 0.08
    if (read.tone === 'accuse') nudge(mind, read.target, weight * trust, read.claim ? 'was named by the Detective' : null)
    if (read.tone === 'clear') nudge(mind, read.target, -weight * trust)
  }
}

/** Learn from a vote once the voted-out player's role is public. */
function learnFromVote(game, minds, votes, out) {
  for (const mind of Object.values(minds)) {
    for (const [voter, target] of Object.entries(votes)) {
      if (out && target === out.id) {
        if (out.role === 'Mafia') nudge(mind, voter, -0.12)
        else nudge(mind, voter, 0.07, `voted out ${out.name}, who was innocent`)
      } else if (out?.role === 'Mafia') {
        nudge(mind, voter, 0.13, `did not vote for ${out.name}, who was Mafia`)
      }
    }
  }
}

/** The Mafia often silences whoever was onto them. */
function learnFromKill(game, minds, victim, lastVotes) {
  const target = lastVotes[victim.id]
  if (!target) return
  for (const mind of Object.values(minds)) nudge(mind, target, 0.08, `was voted by ${victim.name} right before ${victim.name} died`)
}

function ranked(game, bot, mind) {
  return alive(game)
    .filter((p) => p.id !== bot.id && !(bot.role === 'Mafia' && p.role === 'Mafia'))
    .map((p) => ({ p, score: clamp((mind.sus[p.id] ?? 0.3) + (Math.random() - 0.5) * TEMPERS[mind.temper].noise) }))
    .sort((a, b) => b.score - a.score)
}

function nightTarget(game, bot, mind) {
  const living = alive(game)
  const claimed = (role) => living.find((p) => game.claims[role]?.includes(p.id))
  if (bot.role === 'Mafia') {
    const prey = living.filter((p) => p.role !== 'Mafia')
    const partner = Object.values(game.night.kills)[0]
    if (partner && prey.some((p) => p.id === partner)) return partner
    const threat = claimed('detective') || claimed('doctor')
    if (threat && threat.role !== 'Mafia' && Math.random() < 0.8) return threat.id
    // Otherwise remove someone who has been voting for the Mafia, or anyone trusted.
    const hunter = prey.find((p) => game.players.find((m) => m.id === game.lastVotes[p.id])?.role === 'Mafia')
    return (hunter && Math.random() < 0.6 ? hunter : pick(prey)).id
  }
  if (bot.role === 'Doctor') {
    const detective = claimed('detective')
    if (detective && Math.random() < 0.8) return detective.id
    if (Math.random() < 0.35) return bot.id
    const trusted = ranked(game, bot, mind).reverse()
    return (trusted[rand(Math.min(3, trusted.length))]?.p || bot).id
  }
  const known = new Set((game.checks[bot.id] || []).map((c) => c.id))
  const list = ranked(game, bot, mind).filter(({ p }) => !known.has(p.id))
  return (list[0]?.p || pick(living.filter((p) => p.id !== bot.id))).id
}

function voteTarget(game, bot, mind) {
  const tally = {}
  Object.values(game.votes).forEach((id) => { if (id !== 'skip') tally[id] = (tally[id] || 0) + 1 })
  const living = alive(game).length
  const { follow } = TEMPERS[mind.temper]
  const list = ranked(game, bot, mind).map(({ p, score }) => ({ p, score: score + (tally[p.id] || 0) / living * (0.6 + follow) }))
  if (!list.length) return 'skip'
  if (bot.role === 'Mafia') {
    // Sacrifice a partner who is doomed anyway: it buys trust.
    const doomed = alive(game).find((p) => p.role === 'Mafia' && p.id !== bot.id && (tally[p.id] || 0) >= Math.ceil(living / 2))
    if (doomed) return doomed.id
  }
  list.sort((a, b) => b.score - a.score)
  const sure = list[0].score - (list[1]?.score ?? 0)
  if (list[0].score < 0.42 && sure < 0.04 && Math.random() < 0.35) return 'skip'
  return list[0].p.id
}

// ── Talking ─────────────────────────────────────────────────────────────────
function say(mind, lines, vars = {}) {
  const fresh = lines.filter((l) => !mind.said.has(l) && !mind.heard.includes(l))
  if (!fresh.length) return null
  const line = pick(fresh)
  mind.said.add(line)
  mind.heard.push(line)
  if (mind.heard.length > 14) mind.heard.shift()
  return line.replace(/\{(\w+)\}/g, (_, key) => vars[key])
}

function speak(game, bot, mind) {
  // A detective with a result has to decide whether to come forward.
  if (bot.role === 'Detective') {
    const checks = (game.checks[bot.id] || []).filter((c) => game.players.find((p) => p.id === c.id).alive)
    const guilty = checks.find((c) => c.isMafia)
    if (guilty && !mind.said.has(`check:${guilty.id}`)) {
      mind.said.add(`check:${guilty.id}`)
      return pick([
        `I'm the Detective. I checked ${nameOf(game, guilty.id)} and they are Mafia.`,
        `Ok listen, I am the Detective. ${nameOf(game, guilty.id)} is Mafia. Vote them now.`
      ])
    }
    const cleared = checks.find((c) => !c.isMafia && !mind.said.has(`check:${c.id}`))
    if (cleared && Math.random() < 0.35) {
      mind.said.add(`check:${cleared.id}`)
      return pick([`I have a good feeling about ${nameOf(game, cleared.id)}, pretty sure they're innocent.`, `I trust ${nameOf(game, cleared.id)} for now.`])
    }
  }

  const accused = game.chat.slice(-6).reverse().find((m) => m.target === bot.id && m.tone === 'accuse')
  if (accused && !mind.said.has(`answer:${accused.id}`)) {
    mind.said.add(`answer:${accused.id}`)
    const line = say(mind, [
      `${accused.name}, what are you basing that on?`,
      `It's not me. ${accused.name}, why are you so keen to get me out?`,
      `You're wrong about me and you'll lose a villager for it.`,
      `Check my votes. I have nothing to hide.`,
      `If I go, look at ${accused.name} next.`
    ])
    if (line) return line
  }

  const [top, second] = ranked(game, bot, mind)
  if (!top) return null
  const t = top.p.name
  const reason = mind.why[top.p.id]
  if (reason && top.score > 0.4) {
    const line = say(mind, ['{t} {reason}. That bothers me.', 'Why is nobody talking about {t}? They {reason}.', "I'm leaning {t}. They {reason}."], { t, reason })
    if (line) return line
  }
  const last = game.chat[game.chat.length - 1]
  if (last && last.playerId !== bot.id && last.target && last.target !== bot.id && last.tone === 'accuse') {
    const about = nameOf(game, last.target)
    const agree = (mind.sus[last.target] ?? 0.3) > 0.4
    const line = say(mind, agree
      ? [`Yeah, I see it too. {x} is suspicious.`, `Agree with {y}. I'd vote {x}.`, `{x} was on my list as well.`]
      : [`Not sold on {x}, honestly.`, `{y}, do you have anything real on {x}?`, `Feels like {x} is an easy target. Who benefits?`],
    { x: about, y: last.name })
    if (line) return line
  }
  if (top.score > 0.42) {
    const line = say(mind, [`{t} seems suspicious to me.`, `If we vote today, my vote is {t}.`, `{t}, where do you stand? You've been hard to read.`], { t })
    if (line) return line
  }
  if (game.round === 1) {
    return say(mind, [
      'No votes to go on yet. Let people talk.',
      'Anyone notice anything odd?',
      'Day one is always a guess. Skipping might be fine.',
      `Morning. ${second ? second.p.name : t}, thoughts?`,
      "I'd rather hear from the quiet ones first."
    ])
  }
  return say(mind, [
    'Look at who voted for whom yesterday.',
    'We cannot waste this vote.',
    `It's between ${t} and ${second ? second.p.name : 'nobody'} for me.`,
    'Someone here is staying quiet on purpose.',
    'If anyone has information, now is the time.'
  ])
}

/** Direct answer when a human talks to this bot. */
function reply(game, bot, mind, message) {
  const [top] = ranked(game, bot, mind)
  if (message.tone === 'accuse') {
    return say(mind, [`Me? No. ${top ? `Look at ${top.p.name} instead.` : ''}`, "I'm a villager, you're wasting a vote.", `That's a bold call, ${message.name}. Prove it.`, `Convenient, ${message.name}. Very convenient.`])
  }
  if (/\?|who|think/i.test(message.text) && top) {
    return say(mind, [`Right now? ${top.p.name}.`, `My best guess is ${top.p.name}${mind.why[top.p.id] ? `. They ${mind.why[top.p.id]}` : ''}.`, "Not sure yet. I want to see today's votes."])
  }
  return say(mind, ['Fair enough.', 'Hm, noted.', "Ok. I'm listening."])
}

module.exports = { TEMPERS, createMind, readMessage, hear, learnFromVote, learnFromKill, nightTarget, voteTarget, speak, reply }
