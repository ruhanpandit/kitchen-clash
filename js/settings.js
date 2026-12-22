// Settings panel: volume sliders and keybinds, both remembered in this browser.
'use strict';

/* The game keeps running while the panel is open. */
const settingsOpen = () => !$('settings').classList.contains('hide');
function settingsPanel(on) {
  $('settings').classList.toggle('hide', !on);
  $('bSet').setAttribute('aria-expanded', on);
  stopListening();
  if (!on && $('settings').contains(document.activeElement)) document.activeElement.blur();
}
const load = (k) => {
  try {
    return JSON.parse(localStorage[k] || '{}') || {};
  } catch (e) {
    return {};
  }
};
const store = (k, v) => {
  try {
    localStorage[k] = JSON.stringify(v);
  } catch (e) {}
};

/* ---- volume ---- */
{
  const s = load('bdSound');
  for (const r of $('volumes').querySelectorAll('input')) {
    const k = r.dataset.vol,
      show = () => {
        r.style.setProperty('--v', r.value + '%');
        r.nextElementSibling.textContent = r.value;
      };
    if (Number.isFinite(s[k])) Snd.vol[k] = clamp(s[k], 0, 100);
    r.value = Snd.vol[k];
    show();
    r.oninput = () => {
      Snd.vol[k] = +r.value;
      if (k === 'master') Snd.mute = false;
      Snd.applyVolume();
      show();
    };
    // let go: remember it and play a sample
    r.onchange = () => {
      store('bdSound', Snd.vol);
      if (k === 'fx' || k === 'master') Snd.play(['cooked']);
      if (k === 'cook') Snd.play(['sear']);
    };
    // give the keyboard back to the game after a drag
    r.onpointerup = r.onpointercancel = () => r.blur();
  }
  Snd.applyVolume();
}

/* ---- keybinds ---- */
const ACTIONS = {
  // name, then the default primary and alternate key
  up: ['Move up', 'KeyW', 'ArrowUp'],
  down: ['Move down', 'KeyS', 'ArrowDown'],
  left: ['Move left', 'KeyA', 'ArrowLeft'],
  right: ['Move right', 'KeyD', 'ArrowRight'],
  use: ['Use', 'KeyE', 'Space'],
  camera: ['Rotate camera', 'KeyC', ''],
  mute: ['Mute', 'KeyM', ''],
};
const BINDS = {}; // action -> [primary, alternate], '' means not set
const defaultKeys = () => {
  for (const a in ACTIONS) BINDS[a] = ACTIONS[a].slice(1);
};
// keys the browser or the game needs for itself
const canBind = (code) =>
  /^[A-Za-z0-9]+$/.test(code) &&
  !/^(Escape|Tab|CapsLock|Control|Alt|Meta|OS|ContextMenu|PrintScreen|F\d|Unidentified)/.test(code);
const actionOf = (code) => Object.keys(BINDS).find((a) => code && BINDS[a].includes(code));
const keyName = (code) =>
  ({
    ArrowUp: '\u2191',
    ArrowDown: '\u2193',
    ArrowLeft: '\u2190',
    ArrowRight: '\u2192',
    ShiftLeft: 'Left Shift',
    ShiftRight: 'Right Shift',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    BracketLeft: '[',
    BracketRight: ']',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
  })[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
let listening = null; // the slot waiting for a key: { a, i }
function stopListening() {
  if (!listening) return;
  listening = null;
  drawBinds();
}
function setKey(a, i, code) {
  const old = BINDS[a][i],
    b = actionOf(code);
  if (b) {
    // already in use: trade places, but never leave an action without its primary key
    const j = BINDS[b].indexOf(code);
    if (!old && j === 0) return `${keyName(code)} is already the main key for ${ACTIONS[b][0]}.`;
    BINDS[b][j] = old;
  }
  BINDS[a][i] = code;
  store('bdKeys', BINDS);
  return b && b !== a ? `Swapped with ${ACTIONS[b][0]}.` : '';
}
function drawBinds(note = '') {
  const box = $('binds');
  box.textContent = '';
  const make = (tag, text, p, cls) => {
    const e = document.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    p.append(e);
    return e;
  };
  const head = make('div', '', box, 'bind head');
  for (const t of ['', 'Primary', 'Alternate', '']) make('span', t, head);
  for (const a in ACTIONS) {
    const row = make('div', '', box, 'bind');
    make('span', ACTIONS[a][0], row);
    BINDS[a].forEach((code, i) => {
      const wait = listening && listening.a === a && listening.i === i,
        b = make(
          'button',
          wait ? 'Press a key' : code ? keyName(code) : 'None',
          row,
          wait ? 'wait' : code ? '' : 'empty',
        );
      b.setAttribute(
        'aria-label',
        `${ACTIONS[a][0]}, ${i ? 'alternate' : 'primary'} key: ${code ? keyName(code) : 'none'}`,
      );
      b.onclick = () => {
        listening = wait ? null : { a, i };
        drawBinds(listening ? 'Press the new key, or Esc to cancel.' : '');
      };
    });
    if (BINDS[a][1]) {
      const x = make('button', '\u00D7', row, 'clear');
      x.setAttribute('aria-label', `Remove the alternate key for ${ACTIONS[a][0]}`);
      x.onclick = () => {
        listening = null;
        BINDS[a][1] = '';
        store('bdKeys', BINDS);
        drawBinds();
      };
    }
  }
  $('bindMsg').textContent = note;
  // keep the on-screen prompt and the help text in step
  const k = (a) => BINDS[a].filter(Boolean).map(keyName);
  hintE.firstChild.textContent = keyName(BINDS.use[0]);
  const help = $('keyHelp');
  help.textContent = '';
  for (const [names, text] of [
    [['up', 'left', 'down', 'right'].map((a) => k(a)[0]), 'move'],
    [k('use'), 'use'],
    [k('camera'), 'camera'],
    [k('mute'), 'mute'],
  ]) {
    for (const n of names) {
      make('kbd', n, help);
      help.append(' ');
    }
    help.append(text + ' \u00A0 ');
  }
  help.append('(change them in Settings)');
}
{
  defaultKeys();
  const s = load('bdKeys'),
    ok = Object.keys(ACTIONS).every(
      (a) =>
        Array.isArray(s[a]) &&
        s[a].length === 2 &&
        canBind(String(s[a][0])) &&
        (s[a][1] === '' || canBind(String(s[a][1]))),
    ),
    all = ok ? Object.keys(ACTIONS).flatMap((a) => s[a].filter(Boolean)) : [];
  if (ok && new Set(all).size === all.length) for (const a in ACTIONS) BINDS[a] = [...s[a]];
  drawBinds();
}
// catches the key before the game sees it
addEventListener(
  'keydown',
  (e) => {
    if (!listening) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') return stopListening();
    if (e.repeat) return;
    if (!canBind(e.code)) return drawBinds('That key cannot be used. Try another one.');
    const { a, i } = listening;
    listening = null;
    drawBinds(setKey(a, i, e.code));
  },
  true,
);

$('bSet').onclick = () => settingsPanel(!settingsOpen());
$('bSetX').onclick = () => settingsPanel(false);
$('bMute').onclick = () => Snd.toggle();
$('bKeys').onclick = () => {
  listening = null;
  defaultKeys();
  store('bdKeys', BINDS);
  drawBinds('Keys are back to normal.');
};
$('settings').onkeydown = (e) => {
  if (e.key === 'Escape') settingsPanel(false);
};
addEventListener('pointerdown', (e) => {
  if (e.target.closest && !e.target.closest('#settings, #bSet')) settingsPanel(false);
});
