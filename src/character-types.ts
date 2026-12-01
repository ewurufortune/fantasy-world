import type { StyleProp, ViewStyle } from 'react-native';
export type Appearance = Record<string, number>;
export type ActionRequest = { id: number; sequence: number };
export type CharacterProps = {
  paused?: boolean;
  renderKey?: string;
  appearance: Appearance;
  onSnapshot?: (uri:string)=>void;
  /** Milliseconds after the appearance or action changes before the snapshot is taken (default 180). */
  snapshotDelay?: number;
  /** Snapshot size: 1 is 484 × 770, 2 is twice that each way, for a picture shown large. */
  snapshotScale?: number;
  action: ActionRequest;
  posture?: 'standing' | 'seated';
  /** Called with the action id when a story action plays to its end (see ACTION_FINISHED_EVENT). */
  onActionFinished?: (actionId: number) => void;
  onLoadState?: (state: 'loading' | 'ready' | 'error', detail?: string) => void;
  style?: StyleProp<ViewStyle>;
};
export type PlayerProfile={name:string;stageName:string;gender:string;created:boolean};
