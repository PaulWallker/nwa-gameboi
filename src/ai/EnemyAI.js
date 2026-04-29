/**
 * Shared AI state machine used by all enemy types.
 * States: PATROL → ALERT → FLEE / CHASE
 */
export class EnemyAI {
  state = 'PATROL';
  alertTimer = 0;

  constructor(config = {}) {
    this.alertRange  = config.alertRange  ?? 6;
    this.fleeOnAlert = config.fleeOnAlert ?? true;   // false = chase player
    this.alertDelay  = config.alertDelay  ?? 0.4;    // seconds before reacting
  }

  update(dt, selfPos, playerPos) {
    const dist = selfPos.distanceTo(playerPos);

    switch (this.state) {
      case 'PATROL':
        if (dist < this.alertRange) {
          this.alertTimer += dt;
          if (this.alertTimer >= this.alertDelay) {
            this.state = this.fleeOnAlert ? 'FLEE' : 'CHASE';
            this.alertTimer = 0;
          }
        } else {
          this.alertTimer = 0;
        }
        break;

      case 'FLEE':
      case 'CHASE':
        // Handled by entity classes
        break;
    }

    return this.state;
  }

  /** External trigger (e.g. hit by weapon) */
  forceState(s) { this.state = s; this.alertTimer = 0; }
}
