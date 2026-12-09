// Teclado y mando. Acciones: mover, atacar, rodar/acción, cubrirse, objeto, fijar, cámara, pausa.
const MAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyJ: 'attack', KeyX: 'attack', KeyK: 'action', Space: 'jump', KeyL: 'guard', KeyC: 'guard', KeyI: 'item', KeyV: 'item',
  ShiftLeft: 'lock', ShiftRight: 'lock', KeyZ: 'lock', KeyQ: 'camL', KeyE: 'camR', Enter: 'start', Escape: 'start', KeyM: 'mute',
};
const PAD = { 0: 'jump', 1: 'action', 2: 'attack', 3: 'item', 4: 'lock', 5: 'guard', 6: 'lock', 7: 'guard', 9: 'start' };

export class Input {
  constructor() {
    this.down = {}; this.prev = {}; this.kb = {}; this.x = 0; this.y = 0; this.cam = 0; this.any = false; this.usedPad = false;
    addEventListener('keydown', (e) => { const a = MAP[e.code]; if (a) { this.kb[a] = true; e.preventDefault(); } this.anyKey = true; });
    addEventListener('keyup', (e) => { const a = MAP[e.code]; if (a) { this.kb[a] = false; e.preventDefault(); } });
    addEventListener('blur', () => { this.kb = {}; });
    addEventListener('pointerdown', () => { this.anyKey = true; });
  }
  update() {
    this.prev = this.down; const d = this.down = Object.assign({}, this.kb);
    let x = (d.right ? 1 : 0) - (d.left ? 1 : 0), y = (d.up ? 1 : 0) - (d.down ? 1 : 0), cam = (d.camR ? 1 : 0) - (d.camL ? 1 : 0);
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of pads) {
      if (!g) continue;
      const dz = (v) => (Math.abs(v) < 0.2 ? 0 : v);
      const ax = dz(g.axes[0] || 0), ay = dz(g.axes[1] || 0), rx = dz(g.axes[2] || 0);
      if (ax || ay) { x = ax; y = -ay; this.usedPad = true; }
      if (rx) cam = rx;
      g.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) { d[PAD[i]] = true; this.usedPad = true; this.anyKey = true; } });
      if (g.buttons[12] && g.buttons[12].pressed) y = 1; if (g.buttons[13] && g.buttons[13].pressed) y = -1;
      if (g.buttons[14] && g.buttons[14].pressed) x = -1; if (g.buttons[15] && g.buttons[15].pressed) x = 1;
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.x = x; this.y = y; this.cam = cam;
    this.any = this.anyKey; this.anyKey = false;
  }
  // Vibración del mando, si lo hay y la admite.
  rumble(strong = 0.5, ms = 120, weak = strong) { if (!this.usedPad || !navigator.getGamepads) return; for (const g of navigator.getGamepads()) { const v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } }
  hit(a) { return !!this.down[a] && !this.prev[a]; }
  held(a) { return !!this.down[a]; }
  // Pulsación de menú: arriba/abajo con repetición simple.
  menuY() { const a = this.y > 0.5 ? 1 : this.y < -0.5 ? -1 : 0; const r = a !== this._my ? a : 0; this._my = a; return r; }
}
