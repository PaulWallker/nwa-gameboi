import { GameState } from '../core/GameStateRouter';
import type { GameContext } from '../types/game';
import type { OverworldNode } from '../progression/OverworldMap';
import { OVERWORLD_NODES } from '../progression/OverworldMap';
import { MISSION_DEFINITIONS } from '../progression/Missions';

/**
 * OverworldState — retro 2D node map for mission selection and progression.
 *
 * Built with DOM/CSS overlays for easier 2D layout than Three.js.
 * Reads from Progression but never mutates it.
 */
export class OverworldState extends GameState {
  private container: HTMLDivElement | null = null;
  private selectedNodeId = 'hogback-entry';
  private nodeElements = new Map<string, HTMLDivElement>();
  private selector: HTMLDivElement | null = null;
  private cashDisplay: HTMLDivElement | null = null;
  private shopOverlay: HTMLDivElement | null = null;
  private lockedMessage: HTMLDivElement | null = null;
  private metroLine: HTMLDivElement | null = null;
  private metroOffset = 0;
  private lockMessageTimer = 0;
  private connections: { el: HTMLElement; from: OverworldNode; to: OverworldNode }[] = [];
  private resizeListener: (() => void) | null = null;
  private styleEl: HTMLStyleElement | null = null;

  constructor(context: GameContext) {
    super(context);
  }

  enter(): void {
    // Default to a valid node if the previous selection is somehow invalid
    if (!OVERWORLD_NODES.find((n) => n.id === this.selectedNodeId)) {
      this.selectedNodeId = 'hogback-entry';
    }
    this.buildUI();
    this.selectNode(this.selectedNodeId);
    this.resizeListener = () => this.redrawConnections();
    window.addEventListener('resize', this.resizeListener);
  }

  exit(): void {
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
      this.resizeListener = null;
    }
    this.styleEl?.remove();
    this.styleEl = null;
    this.container?.remove();
    this.container = null;
    this.nodeElements.clear();
    this.selector = null;
    this.cashDisplay = null;
    this.shopOverlay = null;
    this.lockedMessage = null;
    this.metroLine = null;
    this.connections = [];
  }

  update(dt: number): void {
    const input = this.context.getInputManager();

    // Animate metro creep line
    this.metroOffset = (this.metroOffset + dt * 20) % 100;
    if (this.metroLine) {
      this.metroLine.style.backgroundPosition = `${this.metroOffset}% 0`;
    }

    // Auto-hide locked message
    if (this.lockMessageTimer > 0) {
      this.lockMessageTimer -= dt;
      if (this.lockMessageTimer <= 0) {
        if (this.lockedMessage) this.lockedMessage.style.display = 'none';
      }
    }

    // Shop overlay absorbs all input
    if (this.shopOverlay) {
      if (input.isActionJustPressed('interact') || input.isActionJustPressed('fire')) {
        this.closeShopOverlay();
      }
      return;
    }

    const currentNode = this.getNode(this.selectedNodeId);
    if (!currentNode) return;

    const connected = this.getConnectedUnlockedNodes(currentNode);

    // Navigation between connected unlocked nodes
    let target: OverworldNode | undefined;

    if (input.isActionJustPressed('moveRight')) {
      target = this.pickNodeInDirection(connected, 1, 0);
    } else if (input.isActionJustPressed('moveLeft')) {
      target = this.pickNodeInDirection(connected, -1, 0);
    } else if (input.isActionJustPressed('moveForward')) {
      target = this.pickNodeInDirection(connected, 0, -1);
    } else if (input.isActionJustPressed('moveBackward')) {
      target = this.pickNodeInDirection(connected, 0, 1);
    }

    if (target) {
      this.context.getAudioManager().playUiSelect();
      this.selectNode(target.id);
    }

    // Node activation
    if (input.isActionJustPressed('interact') || input.isActionJustPressed('fire')) {
      this.context.getAudioManager().playUiConfirm();
      this.activateNode(currentNode);
    }
  }

  render(): void {
    // UI only
  }

  /** Construct the entire overworld DOM. */
  private buildUI(): void {
    this.connections = [];
    this.container = document.createElement('div');
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #1a1a1a;
      z-index: 10;
      overflow: hidden;
      font-family: 'Courier New', Courier, monospace;
    `;

    // Inject keyframe styles for node pulse and parallax
    this.styleEl = document.createElement('style');
    this.styleEl.textContent = `
      @keyframes nodePulse {
        0%, 100% { transform: translate(-50%, -50%) scale(1); }
        50% { transform: translate(-50%, -50%) scale(1.12); }
      }
      @keyframes hillDrift {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50px); }
      }
    `;
    document.head.appendChild(this.styleEl);

    // Parallax background hills
    const hills = [
      { color: '#0d1f0d', height: 120, speed: 40, bottom: 0 },
      { color: '#142614', height: 90, speed: 25, bottom: 0 },
      { color: '#1a331a', height: 60, speed: 15, bottom: 0 },
    ];
    for (const hill of hills) {
      const hillEl = document.createElement('div');
      hillEl.style.cssText = `
        position: absolute;
        bottom: ${hill.bottom}px;
        left: -10%;
        width: 120%;
        height: ${hill.height}px;
        background: ${hill.color};
        border-radius: 50% 50% 0 0;
        z-index: 0;
        opacity: 0.6;
        animation: hillDrift ${hill.speed}s linear infinite alternate;
      `;
      this.container.appendChild(hillEl);
    }

    // Metro creep line (glossy, animates right-to-left)
    this.metroLine = document.createElement('div');
    this.metroLine.style.cssText = `
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      height: 4px;
      transform: translateY(-50%);
      background: linear-gradient(90deg, transparent, #4aa 20%, #4aa 80%, transparent);
      opacity: 0.4;
      background-size: 200% 100%;
      z-index: 1;
    `;
    this.container.appendChild(this.metroLine);

    // Connections (drawn as rotated divs)
    for (const node of OVERWORLD_NODES) {
      for (const targetId of node.connectedTo) {
        const target = this.getNode(targetId);
        if (!target || node.id > target.id) continue; // draw each connection once
        this.drawConnection(node, target);
      }
    }

    // Nodes
    for (const node of OVERWORLD_NODES) {
      this.drawNode(node);
    }

    // Selector (white square outline)
    this.selector = document.createElement('div');
    this.selector.style.cssText = `
      position: absolute;
      width: 48px;
      height: 48px;
      border: 3px solid #fff;
      pointer-events: none;
      transition: left 0.15s, top 0.15s;
      z-index: 5;
    `;
    this.container.appendChild(this.selector);

    // Cash display (top-right)
    this.cashDisplay = document.createElement('div');
    this.cashDisplay.style.cssText = `
      position: absolute;
      top: 16px;
      right: 16px;
      color: #ca4;
      font-size: 20px;
      z-index: 6;
    `;
    this.container.appendChild(this.cashDisplay);

    // Locked message toast
    this.lockedMessage = document.createElement('div');
    this.lockedMessage.textContent = 'Locked';
    this.lockedMessage.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #c44;
      font-size: 32px;
      display: none;
      z-index: 7;
      background: rgba(0,0,0,0.7);
      padding: 12px 24px;
    `;
    this.container.appendChild(this.lockedMessage);

    document.body.appendChild(this.container);
    this.refreshUI();
  }

  /** Draw a thick line between two percentage-positioned nodes. */
  private drawConnection(a: OverworldNode, b: OverworldNode): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ax = (a.x / 100) * vw;
    const ay = (a.y / 100) * vh;
    const bx = (b.x / 100) * vw;
    const by = (b.y / 100) * vh;

    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

    const line = document.createElement('div');
    line.style.cssText = `
      position: absolute;
      top: ${ay}px;
      left: ${ax}px;
      width: ${length}px;
      height: 4px;
      background: #555;
      transform-origin: 0 50%;
      transform: rotate(${angle}deg);
      z-index: 1;
    `;
    this.container!.appendChild(line);
    this.connections.push({ el: line, from: a, to: b });
  }

  /** Recompute all connection lines after a window resize. */
  private redrawConnections(): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (const conn of this.connections) {
      const { el, from, to } = conn;
      const ax = (from.x / 100) * vw;
      const ay = (from.y / 100) * vh;
      const bx = (to.x / 100) * vw;
      const by = (to.y / 100) * vh;
      const dx = bx - ax;
      const dy = by - ay;
      const length = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      el.style.top = `${ay}px`;
      el.style.left = `${ax}px`;
      el.style.width = `${length}px`;
      el.style.transform = `rotate(${angle}deg)`;
    }
  }

  /** Draw a single overworld node with its label. */
  private drawNode(node: OverworldNode): void {
    const el = document.createElement('div');
    const size = 32;
    el.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      left: ${node.x}%;
      top: ${node.y}%;
      transform: translate(-50%, -50%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 3;
      transition: transform 0.1s;
    `;

    const label = document.createElement('div');
    label.textContent = node.name;
    label.style.cssText = `
      position: absolute;
      top: 100%;
      margin-top: 6px;
      white-space: nowrap;
      color: #ccc;
      font-size: 12px;
      text-align: center;
      pointer-events: none;
    `;
    el.appendChild(label);

    this.container!.appendChild(el);
    this.nodeElements.set(node.id, el);
  }

  /** Refresh node colors, checkmarks, and cash based on current progression. */
  private refreshUI(): void {
    const progression = this.context.getProgression();
    const data = progression.getData();

    for (const node of OVERWORLD_NODES) {
      const el = this.nodeElements.get(node.id);
      if (!el) continue;

      let bg = '#666';
      let cursor = 'not-allowed';

      if (node.type === 'mission' && node.missionId) {
        if (progression.isMissionCompleted(node.missionId)) {
          bg = '#44a';
          cursor = 'pointer';
          if (!el.querySelector('.checkmark')) {
            const check = document.createElement('div');
            check.className = 'checkmark';
            check.textContent = '\u2713';
            check.style.cssText = `
              position: absolute;
              color: #fff;
              font-size: 16px;
              font-weight: bold;
            `;
            el.appendChild(check);
          }
        } else if (progression.isMissionUnlocked(node.missionId)) {
          bg = '#4a4';
          cursor = 'pointer';
        }
      } else if (node.type === 'shop') {
        bg = '#ca4';
        cursor = 'pointer';
      } else if (node.type === 'boss' && node.missionId) {
        if (progression.isMissionUnlocked(node.missionId)) {
          bg = '#c44';
          cursor = 'pointer';
        } else {
          bg = '#844';
        }
      }

      el.style.backgroundColor = bg;
      el.style.cursor = cursor;
      el.style.opacity = cursor === 'not-allowed' ? '0.5' : '1';

      // Idle pulse for available missions
      const isAvailableMission =
        node.type === 'mission' &&
        node.missionId &&
        progression.isMissionUnlocked(node.missionId) &&
        !progression.isMissionCompleted(node.missionId);
      const isAvailableBoss =
        node.type === 'boss' &&
        node.missionId &&
        progression.isMissionUnlocked(node.missionId) &&
        !progression.isMissionCompleted(node.missionId);
      if (isAvailableMission || isAvailableBoss) {
        el.style.animation = 'nodePulse 3s ease-in-out infinite';
      } else {
        el.style.animation = 'none';
      }
    }

    if (this.cashDisplay) {
      this.cashDisplay.textContent = `$${data.cash}`;
    }
  }

  /** Snap the selector to a node. */
  private selectNode(nodeId: string): void {
    this.selectedNodeId = nodeId;
    const node = this.getNode(nodeId);
    if (!node || !this.selector) return;

    const size = 48;
    this.selector.style.left = `calc(${node.x}% - ${size / 2}px)`;
    this.selector.style.top = `calc(${node.y}% - ${size / 2}px)`;
  }

  private getNode(id: string): OverworldNode | undefined {
    return OVERWORLD_NODES.find((n) => n.id === id);
  }

  /** Return connected nodes that are currently unlocked/accessible. */
  private getConnectedUnlockedNodes(node: OverworldNode): OverworldNode[] {
    const progression = this.context.getProgression();
    return node.connectedTo
      .map((id) => this.getNode(id))
      .filter((n): n is OverworldNode => {
        if (!n) return false;
        if (n.type === 'mission' && n.missionId) {
          return progression.isMissionUnlocked(n.missionId);
        }
        if (n.type === 'boss' && n.missionId) {
          return progression.isMissionUnlocked(n.missionId);
        }
        if (n.type === 'shop') {
          // Shop unlocks once any adjacent mission is completed
          return n.connectedTo.some((cid) => {
            const c = this.getNode(cid);
            return c && c.missionId && progression.isMissionCompleted(c.missionId);
          });
        }
        return true;
      });
  }

  /** Pick the connected node that best matches the input direction. */
  private pickNodeInDirection(
    candidates: OverworldNode[],
    dx: number,
    dy: number,
  ): OverworldNode | undefined {
    const current = this.getNode(this.selectedNodeId)!;
    let best: OverworldNode | undefined;
    let bestScore = -Infinity;

    for (const candidate of candidates) {
      const cdx = candidate.x - current.x;
      const cdy = candidate.y - current.y;
      const score = cdx * dx + cdy * dy;
      if (score > 0 && score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    return best;
  }

  /** Activate the currently selected node. */
  private activateNode(node: OverworldNode): void {
    const progression = this.context.getProgression();

    if (node.type === 'mission' && node.missionId) {
      if (!progression.isMissionUnlocked(node.missionId)) {
        this.showLockedMessage();
        return;
      }
      const mission = MISSION_DEFINITIONS[node.missionId];
      if (!mission) {
        console.error(`[OverworldState] Mission definition not found: ${node.missionId}`);
        return;
      }
      this.context.setCurrentMission(mission);
      this.context.changeState('loading');
    } else if (node.type === 'shop') {
      this.openShopOverlay();
    } else if (node.type === 'boss' && node.missionId) {
      if (!progression.isMissionUnlocked(node.missionId)) {
        this.showLockedMessage();
        return;
      }
      const mission = MISSION_DEFINITIONS[node.missionId];
      if (!mission) {
        console.error(`[OverworldState] Mission definition not found: ${node.missionId}`);
        return;
      }
      this.context.setCurrentMission(mission);
      this.context.changeState('loading');
    }
  }

  private showLockedMessage(): void {
    if (!this.lockedMessage) return;
    this.lockedMessage.style.display = 'block';
    this.lockMessageTimer = 1.5;
  }

  private openShopOverlay(): void {
    if (this.shopOverlay) return;
    this.shopOverlay = document.createElement('div');
    this.shopOverlay.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.85);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 20;
      color: #ca4;
      font-family: 'Courier New', Courier, monospace;
    `;

    const title = document.createElement('h1');
    title.textContent = "Marnie's Diner";
    title.style.fontSize = '36px';
    title.style.marginBottom = '12px';
    this.shopOverlay.appendChild(title);

    const msg = document.createElement('p');
    msg.textContent = 'Coming soon!';
    msg.style.fontSize = '20px';
    msg.style.color = '#ccc';
    msg.style.marginBottom = '24px';
    this.shopOverlay.appendChild(msg);

    const backBtn = document.createElement('button');
    backBtn.textContent = 'Back';
    backBtn.style.cssText = `
      padding: 10px 24px;
      font-size: 16px;
      background: #333;
      color: #fff;
      border: 2px solid #ca4;
      cursor: pointer;
      font-family: inherit;
    `;
    backBtn.addEventListener('click', () => this.closeShopOverlay());
    this.shopOverlay.appendChild(backBtn);

    this.container!.appendChild(this.shopOverlay);
  }

  private closeShopOverlay(): void {
    this.shopOverlay?.remove();
    this.shopOverlay = null;
  }
}
