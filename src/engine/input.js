// Teclado y mando. Acciones: mover, atacar, rodar/acción, cubrirse, objeto, fijar, cámara, pausa.
export const MAP = {
  KeyP:'options', KeyU:'roll',
  KeyR: 'listen', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyJ: 'attack', KeyX: 'attack', KeyK: 'action', KeyF: 'action', Space: 'jump', KeyL: 'guard', KeyC: 'guard', KeyI: 'item', KeyV: 'item',
  ShiftLeft: 'lock', ShiftRight: 'lock', KeyZ: 'lock', KeyQ: 'camL', KeyE: 'camR', Enter: 'start', Escape: 'cancel', KeyM: 'mute', KeyT: 'title', Backspace: 'title',
};
const PAD = { 0: 'jump', 1: 'action', 2: 'attack', 3: 'item', 4: 'lock', 5: 'guard', 6: 'lock', 7: 'guard', 8: 'cancel', 9: 'start', 10:'options', 11: 'listen' };

export class Input {
  constructor() {
    this.bindings=MAP;this.down = {}; this.prev = {}; this.kb = {}; this.pressed = {}; this.x = 0; this.y = 0; this.cam = 0; this.any = false; this.usedPad = false;
    addEventListener('keydown', (e) => { if(this.capture){e.preventDefault();if(!e.repeat)this.capture(e.code);return;} if(e.metaKey||e.ctrlKey||e.altKey)return; const a = this.bindings[e.code]; if (a) { this.kb[a] = true; if (!e.repeat) this.pressed[a] = true; this.usedPad = false; e.preventDefault(); } this.anyKey = true; });
    addEventListener('keyup', (e) => { const a = this.bindings[e.code]; if (a) { this.kb[a] = false; e.preventDefault(); } });
    addEventListener('blur', () => { this.kb = {}; this.pressed = {}; });
    addEventListener('pointerdown', () => { this.anyKey = true; });
  }
  update() {
    this.prev = this.down; const d = this.down = Object.assign({}, this.kb);
    for (const k in this.pressed) d[k] = true; this.pressed = {};
    let x = (d.right ? 1 : 0) - (d.left ? 1 : 0), y = (d.up ? 1 : 0) - (d.down ? 1 : 0), cam = (d.camR ? 1 : 0) - (d.camL ? 1 : 0);
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], DZ = 0.2;
    for (const g of pads) {
      if (!g) continue;
      // zona muerta radial reescalada en el stick izquierdo y axial reescalada en el derecho
      const lx = g.axes[0] || 0, ly = g.axes[1] || 0, lm = Math.hypot(lx, ly);
      if (lm > DZ) { const sc = Math.min(1, (lm - DZ) / (1 - DZ)) / lm; x = lx * sc; y = -ly * sc; this.usedPad = true; }
      const rx0 = g.axes[2] || 0;
      if (Math.abs(rx0) > DZ) { cam = Math.sign(rx0) * Math.min(1, (Math.abs(rx0) - DZ) / (1 - DZ)); this.usedPad = true; }
      g.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { d[PAD[i]] = true; this.usedPad = true; this.anyKey = true; } });
      if (g.buttons[12] && g.buttons[12].pressed) { y = 1; this.usedPad = true; }
      if (g.buttons[13] && g.buttons[13].pressed) { y = -1; this.usedPad = true; }
      if (g.buttons[14] && g.buttons[14].pressed) { x = -1; this.usedPad = true; }
      if (g.buttons[15] && g.buttons[15].pressed) { x = 1; this.usedPad = true; }
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.x = x; this.y = y; this.cam = cam;
    this.any = this.anyKey; this.anyKey = false;
  }
  // Vibración del mando, si lo hay y la admite.
  rumble(strong = 0.5, ms = 120, weak = strong) { if (this.vibrate===false||!this.usedPad || !navigator.getGamepads) return; for (const g of navigator.getGamepads()) { const v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } }
  hit(a) { return !!this.down[a] && !this.prev[a]; }
  held(a) { return !!this.down[a]; }
  // Pulsación de menú: arriba/abajo e izquierda/derecha con flanco simple.
  menuY() { const a = this.y > 0.5 ? 1 : this.y < -0.5 ? -1 : 0; const r = a !== this._my ? a : 0; this._my = a; return r; }
  menuX() { const a = this.x > 0.5 ? 1 : this.x < -0.5 ? -1 : 0; const r = a !== this._mx ? a : 0; this._mx = a; return r; }
}
