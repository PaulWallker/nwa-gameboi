export type NodeType = 'mission' | 'shop' | 'boss' | 'shortcut';

export interface OverworldNode {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  missionId?: string;
  name: string;
  connectedTo: string[];
}

/**
 * Static overworld node layout for the Hogback vertical slice.
 */
export const OVERWORLD_NODES: OverworldNode[] = [
  {
    id: 'hogback-entry',
    type: 'mission',
    x: 20,
    y: 50,
    missionId: 'hogback-01-toast-lab-takedown',
    name: 'Toast Lab Takedown',
    connectedTo: ['hogback-diner'],
  },
  {
    id: 'hogback-diner',
    type: 'shop',
    x: 40,
    y: 50,
    name: "Marnie's Diner",
    connectedTo: ['hogback-entry', 'hogback-mural'],
  },
  {
    id: 'hogback-mural',
    type: 'mission',
    x: 60,
    y: 40,
    missionId: 'hogback-02-mural-defense',
    name: 'Mural Defense',
    connectedTo: ['hogback-diner', 'hogback-boss'],
  },
  {
    id: 'hogback-boss',
    type: 'boss',
    x: 80,
    y: 50,
    missionId: 'hogback-03-boss-block',
    name: 'Boss Block',
    connectedTo: ['hogback-mural'],
  },
];
