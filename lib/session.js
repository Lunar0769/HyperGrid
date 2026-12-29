// Per-tab identity. The token proves who owns a seat; it is never shown to other players.
const read = (store, key) => { try { return window[store].getItem(key) } catch { return null } }
const write = (store, key, value) => { try { window[store].setItem(key, value) } catch {} }

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O or 1/I
const randomString = (length) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) => LETTERS[n % LETTERS.length]).join('')

export const newRoomCode = () => randomString(6)
export const getName = () => read('localStorage', 'hg:name') || ''
export const saveName = (name) => write('localStorage', 'hg:name', name)
export function getToken() {
  let token = read('sessionStorage', 'hg:token')
  if (!token) write('sessionStorage', 'hg:token', (token = randomString(24)))
  return token
}
export const markCreated = (game, code) => write('sessionStorage', `hg:made:${game}:${code}`, '1')
export const didCreate = (game, code) => read('sessionStorage', `hg:made:${game}:${code}`) === '1'

export function loadSave(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`hg:${key}`)) ?? fallback } catch { return fallback }
}
export const storeSave = (key, value) => write('localStorage', `hg:${key}`, JSON.stringify(value))
