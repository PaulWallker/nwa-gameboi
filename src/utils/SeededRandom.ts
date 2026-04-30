export class SeededRandom {
  private state: number;

  constructor(seed: string) {
    this.state = this.hashString(seed);
  }

  /** Return a deterministic float in [0, 1). */
  random(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max] (inclusive). */
  randomInt(min: number, max: number): number {
    return Math.floor(this.random() * (max - min + 1)) + min;
  }

  /** Float in [min, max). */
  randomFloat(min: number, max: number): number {
    return this.random() * (max - min) + min;
  }

  /** Pick a random element from an array. */
  randomChoice<T>(array: readonly T[]): T {
    return array[this.randomInt(0, array.length - 1)];
  }

  private hashString(str: string): number {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(31, h) + str.charCodeAt(i);
    }
    return h >>> 0;
  }
}
