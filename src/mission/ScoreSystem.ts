/**
 * ScoreSystem tracks Reclaim and Metro Pressure.
 */
export class ScoreSystem {
  reclaim = 0;
  metroPressure = 0;
  enemiesDefeated = 0;

  addReclaim(amount: number): void {
    this.reclaim += amount;
    if (this.reclaim > 100) this.reclaim = 100;
  }

  addMetroPressure(amount: number): void {
    this.metroPressure += amount;
    if (this.metroPressure > 100) this.metroPressure = 100;
  }

  onEnemyDefeated(type: string): void {
    this.enemiesDefeated += 1;
    switch (type) {
      case 'condo-cultist':
        this.addReclaim(10);
        break;
      case 'e-bike-enforcer':
        this.addReclaim(15);
        break;
      case 'vendor-ghoul':
        this.addReclaim(5);
        break;
    }
  }

  update(dt: number): void {
    this.metroPressure += 2 * dt;
    if (this.metroPressure > 100) this.metroPressure = 100;
  }

  isVictory(): boolean {
    return this.reclaim >= 100;
  }

  isFailure(): boolean {
    return this.metroPressure >= 100;
  }
}
