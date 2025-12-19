import { useMemo, useState } from 'react'
import './App.css'

const MORSE = {
  // Латиница
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',

  // Цифры
  '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.',

  // Кириллица
  А: '.-',   Б: '-...', В: '.--',  Г: '--.',
  Д: '-..',  Е: '.',    Ж: '...-', З: '--..',
  И: '..',   Й: '.---', К: '-.-',  Л: '.-..',
  М: '--',   Н: '-.',   О: '---',  П: '.--.',
  Р: '.-.',  С: '...',  Т: '-',    У: '..-',
  Ф: '..-.', Х: '....', Ц: '-.-.', Ч: '---.',
  Ш: '----', Щ: '--.-', Ы: '-.--', Ь: '-..-',
  Э: '..-..', Ю: '..--', Я: '.-.-'
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}
function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5)
}

/* Audio (один контекст на всё приложение) */
let audioCtx = null
let masterGain = null

async function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    masterGain = audioCtx.createGain()
    masterGain.gain.value = 0.15
    masterGain.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume()
  }
}

async function beep(durationMs, freq = 600, onLamp) {
  await ensureAudio()

  if (onLamp) onLamp(true)

  const osc = audioCtx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = freq
  osc.connect(masterGain)

  osc.start()
  osc.stop(audioCtx.currentTime + durationMs / 1000)

  await sleep(durationMs)

  if (onLamp) onLamp(false)
 
  await sleep(8)
}

async function playMorse(code, { unitMs = 140, freq = 600, onLamp } = {}) {
  for (let i = 0; i < code.length; i++) {
    const s = code[i]
    if (s === '.') await beep(unitMs, freq, onLamp)
    else if (s === '-') await beep(unitMs * 3, freq, onLamp)

    if (i !== code.length - 1) await sleep(unitMs) // пауза между элементами
  }
}

async function playText(text, { unitMs = 140, freq = 600, onLamp } = {}) {
  const upper = (text || '').toUpperCase()
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i]

    if (ch === ' ') {
      await sleep(unitMs * 7) // пауза между словами
      continue
    }

    const code = MORSE[ch]
    if (!code) continue

    await playMorse(code, { unitMs, freq, onLamp })

    if (i !== upper.length - 1) await sleep(unitMs * 3) // пауза между буквами
  }
}

export default function App() {
  const keys = useMemo(() => Object.keys(MORSE), [])

  const [lampOn, setLampOn] = useState(false)

  const [letter, setLetter] = useState('A')
  const [unitMs, setUnitMs] = useState(140)
  const [volume, setVolume] = useState(0.15)
  const [text, setText] = useState('SOS')

  // Практика
  const [q, setQ] = useState(() => pick(keys))
  const [opts, setOpts] = useState(() => {
    const wrong = shuffle(keys.filter(k => k !== q)).slice(0, 3)
    return shuffle([q, ...wrong])
  })
  const [result, setResult] = useState('')
  const [streak, setStreak] = useState(0)

  const onLamp = (v) => setLampOn(v)

  const setGain = () => {
    if (masterGain) masterGain.gain.value = volume
  }

  const playSelected = () => {
    setGain()
    playMorse(MORSE[letter], { unitMs, onLamp })
  }

  const playInputText = () => {
    setGain()
    playText(text, { unitMs, onLamp })
  }

  const playFromKeyboard = (sym) => {
    setLetter(sym)
    setGain()
    playMorse(MORSE[sym], { unitMs, onLamp })
  }

  const newRound = () => {
    const nextQ = pick(keys)
    const wrong = shuffle(keys.filter(k => k !== nextQ)).slice(0, 3)
    setQ(nextQ)
    setOpts(shuffle([nextQ, ...wrong]))
    setResult('')
  }

  const playQuestion = () => {
    setGain()
    playMorse(MORSE[q], { unitMs, onLamp })
  }

  const answer = (x) => {
    const ok = x === q
    setResult(ok ? '✅ Верно!' : `❌ Неверно. Было: ${q} (${MORSE[q]})`)
    setStreak(s => (ok ? s + 1 : 0))
    setTimeout(() => newRound(), 650)
  }

  return (
    <div className="container">
      <div className="shell">
        <div className="face">

          <div className="header">
            <div>
              <div className="title">МОРЗЕ</div>
              <div className="subtitle"></div>
            </div>

            <div className="badge">
              <div className={`lamp ${lampOn ? 'on' : ''}`} />
              <div className="small">ЛАМПА</div>
            </div>
          </div>

          <div className="card">
            <h2>Символ</h2>
            <div className="row">
              <div style={{ minWidth: 240 }}>
                <div className="label">Выбери</div>
                <select className="select" value={letter} onChange={(e) => setLetter(e.target.value)}>
                  {Object.keys(MORSE).map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="label">Код</div>
                <div className="mono" style={{ paddingTop: 10 }}>
                  {letter} = {MORSE[letter]}
                </div>
              </div>

              <button className="btn" onClick={playSelected}>▶ PLAY</button>
            </div>

            <div className="hr" />

            <div className="grid" style={{ maxWidth: 560 }}>
              <div>
                <div className="label">Скорость: {unitMs} мс</div>
                <input
                  type="range"
                  min="20"
                  max="400"
                  step="10"
                  value={unitMs}
                  onChange={(e) => setUnitMs(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div className="label">Громкость: {Math.round(volume * 100)}%</div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setVolume(v)
                    if (masterGain) masterGain.gain.value = v
                  }}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Текст</h2>
            <div className="row">
              <input
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Например: SOS, ПРИВЕТ 123"
              />
              <button className="btn" onClick={playInputText}>▶ PLAY TEXT</button>
            </div>
          </div>

          <div className="card">
            <h2>Практика</h2>
            <div className="row">
              <button className="btn" onClick={playQuestion}>▶ QUESTION</button>
              <div className="small">Серия: <b>{streak}</b></div>
              <button className="btn" onClick={newRound}>🔄 NEW</button>
            </div>

            <div className="grid grid-2" style={{ marginTop: 12 }}>
              {opts.map((x) => (
                <button key={x} className="btn" onClick={() => answer(x)}>
                  {x}
                </button>
              ))}
            </div>

            {result && <div style={{ marginTop: 12 }} className="small">{result}</div>}
          </div>

          <div className="card">
            <h2>Клавиатура Морзе (клик → звук)</h2>

            <div className="keyboard">
              {Object.entries(MORSE)
                .sort((a, b) => a[0].localeCompare(b[0], 'ru'))
                .map(([l, c]) => (
                  <button
                    key={l}
                    className="key"
                    onClick={() => playFromKeyboard(l)}
                    title={c}
                  >
                    <div className="key-symbol">{l}</div>
                    <div className="key-code">{c}</div>
                  </button>
                ))}
            </div>
          </div>

          <div className="small" style={{ opacity: .75, textAlign: 'center', marginTop: 10 }}>
          </div>

        </div>
      </div>
    </div>
  )
}
