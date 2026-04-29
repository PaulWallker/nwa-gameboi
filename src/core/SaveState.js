const KEY = 'backroads_save';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; }
  catch { return {}; }
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export const SaveState = {
  completedLevels() { return load().completed ?? []; },

  completeLevel(id) {
    const data = load();
    data.completed = [...new Set([...(data.completed ?? []), id])];
    save(data);
  },

  isComplete(id) { return this.completedLevels().includes(id); },

  getScore() { return load().score ?? 0; },

  addScore(n) {
    const data = load();
    data.score = (data.score ?? 0) + n;
    save(data);
  },

  reset() { localStorage.removeItem(KEY); }
};
