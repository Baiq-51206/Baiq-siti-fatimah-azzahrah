import {
  CameraPreset,
  EndpointConfig,
  EndpointId,
  RouteSegment,
  ScenarioConfig,
  SignalVisualType,
} from '../types/pabx';

// Key infrastructure coordinates in the 3D diorama
export const HUB_ANCHORS = {
  pabxCore: [0, 1.85, -1.2] as [number, number, number],
  pabxLeftPort: [-0.95, 1.5, -1.2] as [number, number, number],
  pabxRightPort: [0.95, 1.5, -1.2] as [number, number, number],
  mdfSwitch: [-4.8, 1.25, -1.2] as [number, number, number],
  ipWifiCore: [4.8, 1.25, -1.2] as [number, number, number],
};

export const ENDPOINTS: EndpointConfig[] = [
  {
    id: 'aocc',
    ext: '100',
    name: 'Ruang Kontrol AOCC (Telepon Meja DLI)',
    shortName: 'AOCC DLI',
    location: 'Ruang Kontrol AOCC',
    deviceType: 'Telepon Meja Operator DLI + BLF',
    protocol: 'DLI Digital / TDM-IP',
    media: 'wired',
    hubId: 'mdf',
    position: [-11.5, 0, -3.6],
    signalAnchor: [-11.1, 1.08, -3.35],
    cameraFocus: {
      position: [-14.2, 4.8, 1.8],
      target: [-11.2, 1.0, -3.5],
    },
  },
  {
    id: 'admin',
    ext: '102',
    name: 'Kantor Administrasi (IP Desk Phone)',
    shortName: 'Admin IP Phone',
    location: 'Kantor Administrasi',
    deviceType: 'Telepon IP Standar Berlayar LCD',
    protocol: 'SIP / PoE LAN',
    media: 'wired',
    hubId: 'mdf',
    position: [-11.5, 0, 3.4],
    signalAnchor: [-11.1, 1.02, 3.25],
    cameraFocus: {
      position: [-14.5, 4.6, 8.2],
      target: [-11.3, 0.9, 3.3],
    },
  },
  {
    id: 'emergency',
    ext: '911',
    name: 'Hotline Darurat (Emergency Line)',
    shortName: 'Hotline Darurat',
    location: 'Pos Siaga Darurat',
    deviceType: 'Telepon Darurat Merah Prioritas Tinggi',
    protocol: 'Analog POTS Direct / Override',
    media: 'wired',
    hubId: 'mdf',
    position: [-7.4, 0, 4.9],
    signalAnchor: [-7.4, 1.48, 4.9],
    cameraFocus: {
      position: [-9.5, 4.2, 9.6],
      target: [-7.4, 1.1, 4.8],
    },
  },
  {
    id: 'gate',
    ext: '105',
    name: 'Area Publik & Gate (Telepon Dinding)',
    shortName: 'Telepon Gate',
    location: 'Area Publik & Gate A2',
    deviceType: 'Telepon Analog Wall-Mount',
    protocol: 'Analog FXS via MDF/IDF',
    media: 'wired',
    hubId: 'mdf',
    position: [-7.4, 0, -4.9],
    signalAnchor: [-7.4, 1.48, -4.65],
    cameraFocus: {
      position: [-9.2, 4.4, 0.6],
      target: [-7.4, 1.2, -4.8],
    },
  },
  {
    id: 'dect',
    ext: '201',
    name: 'Terminal & Apron (Handset IP-DECT)',
    shortName: 'IP-DECT Apron',
    location: 'Area Terminal & Apron',
    deviceType: 'Base Station IP-DECT + Handset Nirkabel',
    protocol: 'IP-DECT 1.88 GHz',
    media: 'wireless',
    hubId: 'ipcore',
    position: [11.4, 0, -3.8],
    transceiverAnchor: [9.2, 3.05, -3.8],
    signalAnchor: [11.55, 1.12, -3.8],
    cameraFocus: {
      position: [14.5, 5.2, 1.8],
      target: [10.4, 1.3, -3.8],
    },
  },
  {
    id: 'vowifi',
    ext: '202',
    name: 'Gudang & Kantor Luar (VoWiFi)',
    shortName: 'VoWiFi Gudang',
    location: 'Area Gudang & Kantor Luar',
    deviceType: 'Access Point Wi-Fi + Smartphone VoWiFi',
    protocol: 'VoWiFi IEEE 802.11ax',
    media: 'wireless',
    hubId: 'ipcore',
    position: [11.4, 0, 3.4],
    transceiverAnchor: [9.6, 3.35, 3.4],
    signalAnchor: [11.4, 1.05, 3.4],
    cameraFocus: {
      position: [14.5, 5.2, 8.6],
      target: [10.6, 1.2, 3.4],
    },
  },
  {
    id: 'airside',
    ext: '301',
    name: 'Lapangan / Airside (Radio HT)',
    shortName: 'Radio HT Airside',
    location: 'Lapangan / Airside',
    deviceType: 'Gateway Radio (RoIP) + Handy Talkie (HT)',
    protocol: 'RoIP Bridge <-> VHF/UHF Airside',
    media: 'wireless',
    hubId: 'ipcore',
    position: [7.6, 0, 4.9],
    transceiverAnchor: [6.8, 2.55, 3.5],
    signalAnchor: [8.1, 1.22, 5.15],
    cameraFocus: {
      position: [10.8, 4.8, 10.2],
      target: [7.6, 1.3, 4.5],
    },
  },
];

export const ENDPOINT_MAP: Record<EndpointId, EndpointConfig> = ENDPOINTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EndpointId, EndpointConfig>
);

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview Hibrida',
    shortLabel: 'Overview Hibrida',
    position: [0, 14.5, 20.5],
    target: [0, 1.0, 0],
  },
  {
    id: 'wired',
    label: 'Zona Wired (Kiri)',
    shortLabel: 'Zona Wired (Kiri)',
    position: [-12.5, 9.2, 12.8],
    target: [-8.6, 1.0, 0],
  },
  {
    id: 'core',
    label: 'Server PABX (Tengah)',
    shortLabel: 'Server PABX (Tengah)',
    position: [0, 5.4, 10.6],
    target: [0, 1.5, -1.2],
  },
  {
    id: 'wireless',
    label: 'Zona Wireless (Kanan)',
    shortLabel: 'Zona Wireless (Kanan)',
    position: [12.5, 9.2, 12.8],
    target: [8.8, 1.3, 0.2],
  },
];

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 1,
    title: 'Skenario 1 · Sesama Jalur Kabel',
    subtitle: 'Telepon Gate (Ext. 105) -> AOCC DLI (Ext. 100)',
    badgeLabel: 'Wired-to-Wired',
    sourceId: 'gate',
    destinationIds: ['aocc'],
    cameraPreset: 'wired',
    isEmergency: false,
    steps: [
      {
        delayMs: 0,
        level: 'signal',
        message: 'Off-hook Telepon Dinding Analog (Ext. 105) di Area Publik & Gate A2.',
      },
      {
        delayMs: 550,
        level: 'signal',
        message: 'Pensinyalan FXS masuk melalui jalur kabel solid menuju Switch LAN / MDF & IDF.',
      },
      {
        delayMs: 1150,
        level: 'info',
        message: 'Server PABX (Call Control & Routing) memetakan Ext. 105 -> Ext. 100 (AOCC DLI).',
      },
      {
        delayMs: 1750,
        level: 'signal',
        message: 'Koneksi Audio TDM/IP aktif melalui jalur kabel biru menuju Konsol AOCC (BLF menyala).',
      },
    ],
  },
  {
    id: 2,
    title: 'Skenario 2 · Sesama Jalur Nirkabel',
    subtitle: 'IP-DECT Apron (Ext. 201) -> VoWiFi Gudang (Ext. 202)',
    badgeLabel: 'Wireless-to-Wireless',
    sourceId: 'dect',
    destinationIds: ['vowifi'],
    cameraPreset: 'wireless',
    isEmergency: false,
    steps: [
      {
        delayMs: 0,
        level: 'wireless',
        message: 'Petugas Apron menekan panggil pada Handset IP-DECT (Ext. 201) -> Base Station DECT.',
      },
      {
        delayMs: 600,
        level: 'wireless',
        message: 'Paket SIP/RTP diteruskan lewat Core Wireless Controller menuju Server PABX Hibrida.',
      },
      {
        delayMs: 1200,
        level: 'info',
        message: 'Modul Pengelolaan Ekstensi PABX meneruskan rute ke ekstensi nirkabel Ext. 202.',
      },
      {
        delayMs: 1850,
        level: 'wireless',
        message: 'Access Point Wi-Fi Gudang memancarkan gelombang VoWiFi ke Smartphone petugas logistik.',
      },
    ],
  },
  {
    id: 3,
    title: 'Skenario 3 · Panggilan Lintas-Media',
    subtitle: 'AOCC DLI (Ext. 100) -> Radio HT Airside (Ext. 301)',
    badgeLabel: 'Cross-Media Call',
    sourceId: 'aocc',
    destinationIds: ['airside'],
    cameraPreset: 'overview',
    isEmergency: false,
    steps: [
      {
        delayMs: 0,
        level: 'cross-media',
        message: 'Operator AOCC (Ext. 100) memanggil Radio HT Airside (Ext. 301) melalui tombol BLF.',
      },
      {
        delayMs: 600,
        level: 'cross-media',
        message: 'Sinyal Kabel DLI masuk ke Switch MDF & IDF lalu diproses Server PABX (Call Control).',
      },
      {
        delayMs: 1250,
        level: 'cross-media',
        message: 'Konversi Sinyal: IP-PABX -> Gateway Radio (RoIP) mengubah paket suara ke frekuensi radio.',
      },
      {
        delayMs: 1900,
        level: 'cross-media',
        message: 'Komunikasi Lintas-Media terhubung: Suara AOCC diterima pada Radio HT petugas Airside.',
      },
    ],
  },
  {
    id: 4,
    title: 'Skenario 4 · Darurat Lintas-Media',
    subtitle: 'Hotline 911 -> Siaran Serentak AOCC, DECT & HT',
    badgeLabel: 'Emergency Override',
    sourceId: 'emergency',
    destinationIds: ['aocc', 'dect', 'airside'],
    cameraPreset: 'overview',
    isEmergency: true,
    steps: [
      {
        delayMs: 0,
        level: 'emergency',
        message: 'ALARM PRIORITAS: Hotline Darurat Merah (Ext. 911) diangkat — memicu Emergency Override!',
      },
      {
        delayMs: 550,
        level: 'emergency',
        message: 'Server PABX Hibrida memutus antrean jalur sibuk & membuka kanal siaran darurat lintas-media.',
      },
      {
        delayMs: 1150,
        level: 'emergency',
        message: 'Broadcast Kabel & Nirkabel serentak menuju AOCC (100), Base Station DECT (201), dan RoIP Airside (301).',
      },
      {
        delayMs: 1800,
        level: 'emergency',
        message: 'SIARAN DARURAT AKTIF: Seluruh unit AOCC, Apron, dan Airside terhubung dalam konferensi darurat.',
      },
    ],
  },
];

/**
 * Generates static infrastructure route curves for the 3D scene
 */
export function buildEndpointStaticSegments(endpoint: EndpointConfig): RouteSegment[] {
  const segments: RouteSegment[] = [];

  if (endpoint.media === 'wired') {
    const start = endpoint.signalAnchor;
    const hub = HUB_ANCHORS.mdfSwitch;
    // Neat right-angle/smoothed floor cable tray path
    const mid1: [number, number, number] = [start[0], 0.12, start[2]];
    const mid2: [number, number, number] = [-6.0, 0.12, start[2] * 0.62];
    const mid3: [number, number, number] = [-5.4, 0.25, hub[2]];
    segments.push({
      id: `wired-${endpoint.id}`,
      points: [start, mid1, mid2, mid3, hub],
      kind: 'wired',
      visualType: 'wired',
    });
  } else {
    // Wireless: IP/WiFi Core -> Transceiver (wired backhaul) + Transceiver -> Device (wireless air wave)
    const hub = HUB_ANCHORS.ipWifiCore;
    const tx = endpoint.transceiverAnchor ?? endpoint.signalAnchor;
    const rx = endpoint.signalAnchor;

    const mid1: [number, number, number] = [5.4, 0.25, hub[2]];
    const mid2: [number, number, number] = [6.2, 0.14, tx[2] * 0.65];
    const mid3: [number, number, number] = [tx[0], 0.14, tx[2]];

    segments.push({
      id: `backhaul-${endpoint.id}`,
      points: [hub, mid1, mid2, mid3, tx],
      kind: 'wired',
      visualType: 'wireless',
    });

    const arcPeak: [number, number, number] = [
      (tx[0] + rx[0]) / 2,
      Math.max(tx[1], rx[1]) + 0.55,
      (tx[2] + rx[2]) / 2,
    ];
    segments.push({
      id: `air-${endpoint.id}`,
      points: [tx, arcPeak, rx],
      kind: 'wireless',
      visualType: 'wireless',
      emitWaves: {
        origin: tx,
        target: rx,
      },
    });
  }

  return segments;
}

/**
 * Resolves the exact sequence of active RouteSegments for a call from source -> destination(s)
 */
export function resolveActiveCallRoutes(
  sourceId: EndpointId,
  destinationIds: EndpointId[],
  isEmergencyOverride = false
): {
  segments: RouteSegment[];
  isCrossMedia: boolean;
} {
  const source = ENDPOINT_MAP[sourceId];
  const destinations = destinationIds.map((id) => ENDPOINT_MAP[id]);
  const hasMixedMedia = destinations.some((d) => d.media !== source.media);
  const isCrossMedia = isEmergencyOverride || hasMixedMedia;

  const segments: RouteSegment[] = [];

  const getVisualType = (baseKind: 'wired' | 'wireless', endpointMedia: 'wired' | 'wireless'): SignalVisualType => {
    if (isCrossMedia) return 'cross-media';
    if (endpointMedia === 'wireless' || baseKind === 'wireless') return 'wireless';
    return 'wired';
  };

  // Helper to push source -> hub -> core OR core -> hub -> dest
  const addEndpointLegs = (ep: EndpointConfig, direction: 'to-core' | 'from-core') => {
    const visual = getVisualType(ep.media, ep.media);

    if (ep.media === 'wired') {
      const start = ep.signalAnchor;
      const hub = HUB_ANCHORS.mdfSwitch;
      const mid1: [number, number, number] = [start[0], 0.12, start[2]];
      const mid2: [number, number, number] = [-6.0, 0.12, start[2] * 0.62];
      const mid3: [number, number, number] = [-5.4, 0.25, hub[2]];
      const pts =
        direction === 'to-core'
          ? [start, mid1, mid2, mid3, hub]
          : [hub, mid3, mid2, mid1, start];

      segments.push({
        id: `active-${direction}-${ep.id}`,
        points: pts,
        kind: 'wired',
        visualType: visual,
      });

      // Trunk between MDF & PABX Core
      const trunkPts: [number, number, number][] =
        direction === 'to-core'
          ? [HUB_ANCHORS.mdfSwitch, [-2.8, 1.4, -1.2], HUB_ANCHORS.pabxLeftPort, HUB_ANCHORS.pabxCore]
          : [HUB_ANCHORS.pabxCore, HUB_ANCHORS.pabxLeftPort, [-2.8, 1.4, -1.2], HUB_ANCHORS.mdfSwitch];
      segments.push({
        id: `active-trunk-${direction}-${ep.id}`,
        points: trunkPts,
        kind: 'wired',
        visualType: visual,
      });
    } else {
      const hub = HUB_ANCHORS.ipWifiCore;
      const tx = ep.transceiverAnchor ?? ep.signalAnchor;
      const rx = ep.signalAnchor;

      const mid1: [number, number, number] = [5.4, 0.25, hub[2]];
      const mid2: [number, number, number] = [6.2, 0.14, tx[2] * 0.65];
      const mid3: [number, number, number] = [tx[0], 0.14, tx[2]];
      const arcPeak: [number, number, number] = [
        (tx[0] + rx[0]) / 2,
        Math.max(tx[1], rx[1]) + 0.55,
        (tx[2] + rx[2]) / 2,
      ];

      if (direction === 'to-core') {
        segments.push({
          id: `active-air-in-${ep.id}`,
          points: [rx, arcPeak, tx],
          kind: 'wireless',
          visualType: visual,
          emitWaves: { origin: tx, target: rx },
        });
        segments.push({
          id: `active-backhaul-in-${ep.id}`,
          points: [tx, mid3, mid2, mid1, hub],
          kind: 'wired',
          visualType: visual,
        });
        segments.push({
          id: `active-trunk-in-${ep.id}`,
          points: [hub, [2.8, 1.4, -1.2], HUB_ANCHORS.pabxRightPort, HUB_ANCHORS.pabxCore],
          kind: 'wired',
          visualType: visual,
        });
      } else {
        segments.push({
          id: `active-trunk-out-${ep.id}`,
          points: [HUB_ANCHORS.pabxCore, HUB_ANCHORS.pabxRightPort, [2.8, 1.4, -1.2], hub],
          kind: 'wired',
          visualType: visual,
        });
        segments.push({
          id: `active-backhaul-out-${ep.id}`,
          points: [hub, mid1, mid2, mid3, tx],
          kind: 'wired',
          visualType: visual,
        });
        segments.push({
          id: `active-air-out-${ep.id}`,
          points: [tx, arcPeak, rx],
          kind: 'wireless',
          visualType: visual,
          emitWaves: { origin: tx, target: rx },
        });
      }
    }
  };

  addEndpointLegs(source, 'to-core');
  destinations.forEach((dest) => addEndpointLegs(dest, 'from-core'));

  return { segments, isCrossMedia };
}
