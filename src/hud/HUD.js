export class HUD {
  constructor() {
    this._healthFill  = document.getElementById('health-fill');
    this._healthText  = document.getElementById('health-text');
    this._scoreVal    = document.getElementById('score-value');
    this._propFill    = document.getElementById('propval-fill');
    this._propLabel   = document.getElementById('propval-label-val');
    this._objList     = document.getElementById('obj-list');
  }

  updateHealth(hp) {
    const pct = Math.max(0, Math.min(100, hp));
    this._healthFill.style.width = `${pct}%`;
    this._healthText.textContent = `${Math.round(pct)}`;

    // Color shift as health drops
    const g = Math.round((pct / 100) * 60);
    this._healthFill.style.background = `linear-gradient(to right, rgb(${180 - g},0,0), rgb(255,${g * 2},0))`;
  }

  updateScore(score) {
    this._scoreVal.textContent = score.toLocaleString();
  }

  /** propValue: 0–1 where 0 = max lowered (player winning) */
  updatePropertyValue(propValue) {
    const pct = Math.max(0, Math.min(1, propValue));
    this._propFill.style.width = `${pct * 100}%`;
    const dollars = Math.round(pct * 5);
    this._propLabel.textContent = '$'.repeat(Math.max(1, dollars));
  }

  updateObjectives(objectives, progress) {
    this._objList.innerHTML = '';
    for (const obj of objectives) {
      const done = this._isComplete(obj, progress);
      const div  = document.createElement('div');
      div.className = `obj-item${done ? ' done' : ''}`;

      if (obj.count) {
        const cur = Math.min(progress[obj.id] ?? 0, obj.count);
        div.textContent = `${done ? '✓' : '○'} ${obj.label} (${cur}/${obj.count})`;
      } else if (obj.duration) {
        const elapsed = Math.min(Math.round(progress[obj.id] ?? 0), obj.duration);
        div.textContent = `${done ? '✓' : '○'} ${obj.label} ${elapsed}/${obj.duration}s`;
      } else {
        div.textContent = `${done ? '✓' : '○'} ${obj.label}`;
      }

      this._objList.appendChild(div);
    }
  }

  _isComplete(obj, progress) {
    const v = progress[obj.id] ?? 0;
    if (obj.count)    return v >= obj.count;
    if (obj.duration) return v >= obj.duration;
    return !!v;
  }
}
