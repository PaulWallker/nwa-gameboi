export class StateMachine {
  #states;
  #current = null;
  #name = null;

  constructor(states) {
    this.#states = states;
  }

  async transition(name, data = {}) {
    await this.#current?.exit?.();
    this.#name = name;
    this.#current = this.#states[name];
    if (!this.#current) throw new Error(`Unknown state: ${name}`);
    await this.#current.enter?.(data);
  }

  update(dt) { this.#current?.update?.(dt); }
  render()    { this.#current?.render?.(); }

  get currentName() { return this.#name; }
}
