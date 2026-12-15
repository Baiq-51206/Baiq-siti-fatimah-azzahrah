export type ZoneId = 'overview' | 'wired' | 'core' | 'wireless';

export type MediaCategory = 'wired' | 'wireless';

export type SignalVisualType = 'wired' | 'wireless' | 'cross-media';

export type EndpointId =
  | 'aocc'
  | 'admin'
  | 'emergency'
  | 'gate'
  | 'dect'
  | 'vowifi'
  | 'airside';

export type CallStatus =
  | 'idle'
  | 'dialing'
  | 'ringing'
  | 'connected'
  | 'hold'
  | 'transferring'
  | 'emergency';

export interface EndpointConfig {
  id: EndpointId;
  ext: string;
  name: string;
  shortName: string;
  location: string;
  deviceType: string;
  protocol: string;
  media: MediaCategory;
  hubId: 'mdf' | 'ipcore';
  /** Anchor position of the station base in 3D world space */
  position: [number, number, number];
  /** Signal terminal anchor point on the device itself */
  signalAnchor: [number, number, number];
  /** Optional intermediate wireless transceiver anchor (for IP-DECT BS, AP Wi-Fi, RoIP GW) */
  transceiverAnchor?: [number, number, number];
  cameraFocus: {
    position: [number, number, number];
    target: [number, number, number];
  };
}

export interface CameraPreset {
  id: ZoneId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface RouteSegment {
  id: string;
  points: [number, number, number][];
  /** Base infrastructure type of the segment */
  kind: 'wired' | 'wireless';
  /** Active visual mode when a call traverses this segment */
  visualType: SignalVisualType;
  /** Whether to emit expanding wireless torus waves at the transceiver */
  emitWaves?: {
    origin: [number, number, number];
    target: [number, number, number];
  };
}

export interface ActiveCallState {
  status: CallStatus;
  sourceId: EndpointId;
  destinationIds: EndpointId[];
  isCrossMedia: boolean;
  isEmergencyOverride: boolean;
  activeScenarioId: number | null;
  startedAt: number | null;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'signal' | 'wireless' | 'cross-media' | 'emergency';
  message: string;
}

export interface ScenarioConfig {
  id: number;
  title: string;
  subtitle: string;
  badgeLabel: string;
  sourceId: EndpointId;
  destinationIds: EndpointId[];
  cameraPreset: ZoneId;
  isEmergency: boolean;
  steps: {
    delayMs: number;
    level: LogEntry['level'];
    message: string;
  }[];
}
