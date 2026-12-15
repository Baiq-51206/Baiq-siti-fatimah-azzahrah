import * as THREE from 'three';
import { EndpointId } from '../types/pabx';
import {
  createContactShadowTexture,
  createDioramaFloorTexture,
  createGateSignTexture,
  createPlaqueTexture,
  createRadarScreenTexture,
} from './textures';

export interface SceneModelHandles {
  callControlLeds: THREE.MeshStandardMaterial[];
  extensionMgrLeds: THREE.MeshStandardMaterial[];
  aoccBlfLeds: THREE.MeshStandardMaterial[];
  emergencyBeaconMat: THREE.MeshStandardMaterial;
  emergencyBeaconLight: THREE.PointLight;
  endpointHalos: Record<EndpointId, THREE.MeshStandardMaterial>;
  clickables: THREE.Object3D[];
}

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.CanvasTexture,
  width: number,
  depth: number
) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.015;
  parent.add(plane);
}

function addFloorPlaque(
  parent: THREE.Object3D,
  title: string,
  subtitle: string,
  accent: string,
  anisotropy: number,
  offsetZ: number,
  width = 2.6
) {
  const tex = createPlaqueTexture(title, subtitle, accent, anisotropy);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.4,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.1,
    emissive: 0x0f172a,
    emissiveIntensity: 0.2,
  });

  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.08, 0.88), frameMat);
  base.rotation.x = -0.35;
  base.castShadow = true;
  group.add(base);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.78), faceMat);
  face.rotation.x = -0.35;
  face.position.set(0, 0.025, 0.042);
  group.add(face);

  group.position.set(0, 0.18, offsetZ);
  parent.add(group);
}

function addEndpointHalo(
  parent: THREE.Object3D,
  colorHex: number,
  radius = 1.45
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.22,
    roughness: 0.3,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.1, radius, 48), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.028;
  parent.add(ring);
  return mat;
}

function addClickableHitbox(
  parent: THREE.Object3D,
  size: [number, number, number],
  centerY: number,
  endpointId: EndpointId,
  clickables: THREE.Object3D[]
) {
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = centerY;
  hitbox.layers.set(1);
  hitbox.userData.endpointId = endpointId;
  parent.add(hitbox);
  clickables.push(hitbox);
}

export function buildAirportDioramaScene(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  anisotropy: number
): SceneModelHandles {
  const shadowTex = createContactShadowTexture();

  const callControlLeds: THREE.MeshStandardMaterial[] = [];
  const extensionMgrLeds: THREE.MeshStandardMaterial[] = [];
  const aoccBlfLeds: THREE.MeshStandardMaterial[] = [];
  const clickables: THREE.Object3D[] = [];

  // Shared calibrated PBR materials
  const matSteelDark = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.34,
  });
  const matSteelLight = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const matChassisWhite = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.15,
    roughness: 0.42,
  });
  const matDarkPlastic = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.12,
    roughness: 0.62,
  });
  const matDeskWood = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.1,
    roughness: 0.55,
  });
  const matSafetyYellow = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.22,
    roughness: 0.38,
  });

  // 1. DIORAMA FLOOR & AIRPORT TERMINAL CONTEXT
  const dioramaGroup = new THREE.Group();
  const floorTex = createDioramaFloorTexture(anisotropy);
  const floorBase = new THREE.Mesh(
    new THREE.BoxGeometry(31.5, 0.5, 16.5),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.25,
      roughness: 0.7,
    })
  );
  floorBase.position.y = -0.27;
  floorBase.receiveShadow = true;
  dioramaGroup.add(floorBase);

  const floorTopMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.75,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const floorTop = new THREE.Mesh(new THREE.PlaneGeometry(31.2, 16.2), floorTopMat);
  floorTop.rotation.x = -Math.PI / 2;
  floorTop.position.y = 0.005;
  floorTop.receiveShadow = true;
  dioramaGroup.add(floorTop);

  // Subtle metallic trim edge around diorama platform
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.82,
    roughness: 0.25,
  });
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(31.6, 0.12, 0.16), trimMat);
  trimFront.position.set(0, -0.02, 8.26);
  dioramaGroup.add(trimFront);

  // Airport Terminal Architectural Backdrop Ribbing (rear edge z = -7.6)
  for (let x = -13; x <= 13; x += 6.5) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), matSteelDark);
    pillar.position.set(x, 1.9, -7.5);
    pillar.castShadow = true;
    dioramaGroup.add(pillar);

    // Curved roof canopy wing accent
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 1.9), matSteelLight);
    beam.position.set(x, 3.82, -6.85);
    beam.rotation.x = -0.14;
    dioramaGroup.add(beam);
  }
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(27.5, 0.12, 1.8),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.55,
      roughness: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  canopyRoof.position.set(0, 3.92, -6.9);
  dioramaGroup.add(canopyRoof);

  // Miniature Stylized UPG Air Traffic Control Tower (rear-right landmark at x=2.8, z=-6.6)
  const towerGroup = new THREE.Group();
  const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 4.4, 12), matChassisWhite);
  towerShaft.position.y = 2.2;
  towerShaft.castShadow = true;
  towerGroup.add(towerShaft);

  const towerCabBase = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.45, 0.45, 12), matSteelDark);
  towerCabBase.position.y = 4.55;
  towerGroup.add(towerCabBase);

  const towerGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.84, 0.65, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.65,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
    })
  );
  towerGlass.position.y = 5.08;
  towerGroup.add(towerGlass);

  const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.05, 0.35, 12), matSteelDark);
  towerRoof.position.y = 5.58;
  towerGroup.add(towerRoof);

  const towerRadar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.16), matSafetyYellow);
  towerRadar.position.y = 5.9;
  towerGroup.add(towerRadar);

  towerGroup.position.set(2.9, 0, -6.5);
  dioramaGroup.add(towerGroup);

  scene.add(dioramaGroup);

  // 2. ZONA TENGAH: RAK SERVER UTAMA PABX HIBRIDA (19-INCH RACK CABINET)
  const pabxGroup = new THREE.Group();
  addContactShadow(pabxGroup, shadowTex, 3.4, 2.8);

  // Raised server plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.1), matSteelDark);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  pabxGroup.add(plinth);

  // Rack cabinet frame (4 corner posts + top/bottom/back/sides)
  const rackW = 1.9;
  const rackH = 3.55;
  const rackD = 1.5;
  const postGeo = new THREE.BoxGeometry(0.11, rackH, 0.11);
  [
    [-rackW / 2, -rackD / 2],
    [rackW / 2, -rackD / 2],
    [-rackW / 2, rackD / 2],
    [rackW / 2, rackD / 2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, matSteelDark);
    post.position.set(px, 0.16 + rackH / 2, pz);
    post.castShadow = true;
    pabxGroup.add(post);
  });

  const rackTop = new THREE.Mesh(new THREE.BoxGeometry(rackW + 0.14, 0.14, rackD + 0.14), matSteelDark);
  rackTop.position.y = 0.16 + rackH + 0.07;
  rackTop.castShadow = true;
  pabxGroup.add(rackTop);

  // Top cooling louver fan module
  const fanHousing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.9), matSteelLight);
  fanHousing.position.y = 0.16 + rackH + 0.18;
  pabxGroup.add(fanHousing);

  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(rackW, rackH, 0.08), matDarkPlastic);
  rackBack.position.set(0, 0.16 + rackH / 2, -rackD / 2 + 0.04);
  pabxGroup.add(rackBack);

  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.45,
    transparent: true,
    opacity: 0.72,
  });
  [-rackW / 2 + 0.03, rackW / 2 - 0.03].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, rackH - 0.1, rackD - 0.1), sideMat);
    side.position.set(sx, 0.16 + rackH / 2, 0);
    pabxGroup.add(side);
  });

  // Interior Module 1: Call Control & Routing (Upper 2U)
  const mod1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.74, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 })
  );
  mod1.position.set(0, 2.85, -0.05);
  pabxGroup.add(mod1);

  const mod1Face = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.45, roughness: 0.35 })
  );
  mod1Face.position.set(0, 2.85, 0.54);
  pabxGroup.add(mod1Face);

  // LED indicators on Module 1 (Green/Blue active LEDs)
  for (let i = 0; i < 6; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x22c55e : 0x3b82f6,
      emissive: i % 2 === 0 ? 0x22c55e : 0x3b82f6,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), ledMat);
    led.rotation.x = Math.PI / 2;
    led.position.set(-0.5 + i * 0.2, 2.95, 0.57);
    pabxGroup.add(led);
    callControlLeds.push(ledMat);
  }

  // Interior Module 2: Pengelolaan Ekstensi (Wired & Wireless) (Middle 2U)
  const mod2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.74, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 })
  );
  mod2.position.set(0, 1.88, -0.05);
  pabxGroup.add(mod2);

  const mod2Face = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x164e63, metalness: 0.45, roughness: 0.35 })
  );
  mod2Face.position.set(0, 1.88, 0.54);
  pabxGroup.add(mod2Face);

  for (let i = 0; i < 6; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), ledMat);
    led.rotation.x = Math.PI / 2;
    led.position.set(-0.5 + i * 0.2, 1.98, 0.57);
    pabxGroup.add(led);
    extensionMgrLeds.push(ledMat);
  }

  // Interior Module 3: Power Supply & Trunk Gateway (Lower)
  const mod3 = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.78, 1.15), matSteelDark);
  mod3.position.set(0, 0.85, -0.05);
  pabxGroup.add(mod3);

  // Transparent Glass Front Door (Multi-layer sorting safe)
  const glassDoorMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    metalness: 0.05,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 1.0,
    ior: 1.5,
    thickness: 0.15,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(rackW - 0.18, rackH - 0.18, 0.04), glassDoorMat);
  glassDoor.position.set(0, 0.16 + rackH / 2, rackD / 2 - 0.02);
  glassDoor.renderOrder = 6;
  pabxGroup.add(glassDoor);

  // Door handle
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.08), matSteelLight);
  doorHandle.position.set(rackW / 2 - 0.18, 1.95, rackD / 2 + 0.04);
  pabxGroup.add(doorHandle);

  addFloorPlaque(
    pabxGroup,
    'SERVER PABX HIBRIDA',
    'Call Control · Ext. Manager',
    '#818cf8',
    anisotropy,
    1.55,
    3.1
  );

  pabxGroup.position.set(0, 0, -1.2);
  scene.add(pabxGroup);

  // 2B. SWITCH LAN / MDF & IDF (Left Distribution Hub)
  const mdfGroup = new THREE.Group();
  addContactShadow(mdfGroup, shadowTex, 2.2, 1.8);
  const mdfCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.95), matSteelDark);
  mdfCabinet.position.y = 1.08;
  mdfCabinet.castShadow = true;
  mdfGroup.add(mdfCabinet);

  const mdfPatchPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.42, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.4, roughness: 0.35 })
  );
  mdfPatchPanel.position.set(0, 1.65, 0.48);
  mdfGroup.add(mdfPatchPanel);

  // MDF Krone punch-down block strip
  const kroneStrip = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.52, 0.06), matChassisWhite);
  kroneStrip.position.set(0, 1.05, 0.48);
  mdfGroup.add(kroneStrip);

  for (let i = 0; i < 6; i++) {
    const portLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.05, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.4 })
    );
    portLed.position.set(-0.45 + i * 0.18, 1.72, 0.52);
    mdfGroup.add(portLed);
  }

  addFloorPlaque(mdfGroup, 'SWITCH LAN / MDF & IDF', 'Distribusi Jalur Kabel', '#3b82f6', anisotropy, 1.15, 2.65);
  mdfGroup.position.set(-4.8, 0, -1.2);
  scene.add(mdfGroup);

  // 2C. INFRASTRUKTUR JARINGAN IP/WI-FI & RoIP CONTROLLER (Right Distribution Hub)
  const ipHubGroup = new THREE.Group();
  addContactShadow(ipHubGroup, shadowTex, 2.2, 1.8);
  const ipCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.95), matSteelDark);
  ipCabinet.position.y = 1.08;
  ipCabinet.castShadow = true;
  ipHubGroup.add(ipCabinet);

  const controllerFace = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.48, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, metalness: 0.35, roughness: 0.35 })
  );
  controllerFace.position.set(0, 1.62, 0.48);
  ipHubGroup.add(controllerFace);

  const roipDspFace = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.42, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 })
  );
  roipDspFace.position.set(0, 1.06, 0.48);
  ipHubGroup.add(roipDspFace);

  // Dual external dipole antennas on top of IP/WiFi hub
  [-0.45, 0.45].forEach((ax) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 10), matDarkPlastic);
    ant.position.set(ax, 2.5, 0);
    ipHubGroup.add(ant);
  });

  addFloorPlaque(ipHubGroup, 'JARINGAN IP / WI-FI', 'Core Wireless & RoIP', '#06b6d4', anisotropy, 1.15, 2.65);
  ipHubGroup.position.set(4.8, 0, -1.2);
  scene.add(ipHubGroup);

  // 3. ZONA KIRI: 4 STASIUN JALUR KABEL (WIRED PATH)
  const endpointHalos = {} as Record<EndpointId, THREE.MeshStandardMaterial>;

  // 3A. RUANG KONTROL AOCC (Ext. 100) — Meja Konsol Operator + Dual Monitor + Telepon DLI BLF
  const aoccGroup = new THREE.Group();
  addContactShadow(aoccGroup, shadowTex, 3.2, 2.4);
  endpointHalos.aocc = addEndpointHalo(aoccGroup, 0x3b82f6, 1.65);

  const aoccDeskTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.25), matDeskWood);
  aoccDeskTop.position.set(0, 0.85, 0);
  aoccDeskTop.castShadow = true;
  aoccDeskTop.receiveShadow = true;
  aoccGroup.add(aoccDeskTop);

  [
    [-1.05, -0.5],
    [1.05, -0.5],
    [-1.05, 0.5],
    [1.05, 0.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), matSteelDark);
    leg.position.set(lx, 0.41, lz);
    leg.castShadow = true;
    aoccGroup.add(leg);
  });

  // Dual curved/angled monitors with ATC radar texture
  const radarTex = createRadarScreenTexture(anisotropy);
  const screenMat = new THREE.MeshStandardMaterial({
    map: radarTex,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  [-0.56, 0.56].forEach((mx, idx) => {
    const mon = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.3, 10), matSteelDark);
    stand.position.y = 0.15;
    mon.add(stand);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.06), matDarkPlastic);
    frame.position.y = 0.48;
    mon.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.87, 0.5), screenMat);
    screen.position.set(0, 0.48, 0.034);
    mon.add(screen);
    mon.position.set(mx, 0.9, -0.34);
    mon.rotation.y = idx === 0 ? 0.16 : -0.16;
    aoccGroup.add(mon);
  });

  // Telepon Meja Operator DLI with BLF (Busy Lamp Field)
  const dliPhone = new THREE.Group();
  const dliBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.42), matSteelDark);
  dliBody.rotation.x = 0.2;
  dliPhone.add(dliBody);
  const dliHandset = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 6, 10), matDarkPlastic);
  dliHandset.rotation.x = Math.PI / 2;
  dliHandset.position.set(-0.18, 0.1, 0);
  dliPhone.add(dliHandset);

  // BLF LED grid (3x3)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const blfMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.7,
      });
      const blf = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.035), blfMat);
      blf.position.set(0.06 + c * 0.065, 0.08 + r * 0.015, -0.06 + r * 0.07);
      dliPhone.add(blf);
      aoccBlfLeds.push(blfMat);
    }
  }
  dliPhone.position.set(0.38, 0.96, 0.26);
  aoccGroup.add(dliPhone);

  addFloorPlaque(aoccGroup, 'RUANG KONTROL AOCC', 'Telepon Meja DLI · Ext. 100', '#3b82f6', anisotropy, 1.35, 2.75);
  addClickableHitbox(aoccGroup, [2.6, 1.8, 1.6], 0.9, 'aocc', clickables);
  aoccGroup.position.set(-11.5, 0, -3.6);
  scene.add(aoccGroup);

  // 3B. KANTOR ADMINISTRASI (Ext. 102) — Meja Kerja + Telepon IP Standar
  const adminGroup = new THREE.Group();
  addContactShadow(adminGroup, shadowTex, 2.7, 2.0);
  endpointHalos.admin = addEndpointHalo(adminGroup, 0x3b82f6, 1.45);

  const adminTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 1.05), matDeskWood);
  adminTop.position.y = 0.82;
  adminTop.castShadow = true;
  adminGroup.add(adminTop);

  [
    [-0.88, -0.42],
    [0.88, -0.42],
    [-0.88, 0.42],
    [0.88, 0.42],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8), matSteelLight);
    leg.position.set(lx, 0.39, lz);
    adminGroup.add(leg);
  });

  // Office monitor
  const officeMon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.05), matDarkPlastic);
  officeMon.position.set(-0.35, 1.25, -0.25);
  adminGroup.add(officeMon);
  const officeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.74, 0.43),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, emissive: 0x1d4ed8, emissiveIntensity: 0.4 })
  );
  officeScreen.position.set(-0.35, 1.25, -0.22);
  adminGroup.add(officeScreen);

  // IP Desk Phone with backlit LCD
  const ipPhone = new THREE.Group();
  const ipBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.36), matDarkPlastic);
  ipBase.rotation.x = 0.25;
  ipPhone.add(ipBase);
  const ipLcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 })
  );
  ipLcd.rotation.x = -Math.PI / 2 + 0.25;
  ipLcd.position.set(0.06, 0.08, -0.05);
  ipPhone.add(ipLcd);
  const ipHandset = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.24, 6, 10), matSteelDark);
  ipHandset.rotation.x = Math.PI / 2;
  ipHandset.position.set(-0.13, 0.09, 0);
  ipPhone.add(ipHandset);
  ipPhone.position.set(0.42, 0.92, 0.12);
  adminGroup.add(ipPhone);

  addFloorPlaque(adminGroup, 'KANTOR ADMINISTRASI', 'IP Desk Phone · Ext. 102', '#3b82f6', anisotropy, 1.2, 2.65);
  addClickableHitbox(adminGroup, [2.2, 1.7, 1.4], 0.85, 'admin', clickables);
  adminGroup.position.set(-11.5, 0, 3.4);
  scene.add(adminGroup);

  // 3C. HOTLINE DARURAT (Ext. 911) — Telepon Darurat Merah Menyala + Beacon
  const emergGroup = new THREE.Group();
  addContactShadow(emergGroup, shadowTex, 1.9, 1.9);
  endpointHalos.emergency = addEndpointHalo(emergGroup, 0xef4444, 1.35);

  const emergBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.18, 16), matSafetyYellow);
  emergBase.position.y = 0.09;
  emergBase.castShadow = true;
  emergGroup.add(emergBase);

  const emergPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 1.55, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.35, roughness: 0.32 })
  );
  emergPillar.position.y = 0.95;
  emergPillar.castShadow = true;
  emergGroup.add(emergPillar);

  // Bright Crimson Emergency Phone Box
  const emergPhoneBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.62, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      metalness: 0.25,
      roughness: 0.22,
    })
  );
  emergPhoneBox.position.set(0, 1.38, 0.16);
  emergGroup.add(emergPhoneBox);

  const emergHandset = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.32, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 })
  );
  emergHandset.position.set(0, 1.38, 0.31);
  emergGroup.add(emergHandset);

  // Top Beacon Dome
  const emergencyBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.6,
    roughness: 0.15,
  });
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 16), emergencyBeaconMat);
  beaconDome.position.y = 1.86;
  emergGroup.add(beaconDome);

  const emergencyBeaconLight = new THREE.PointLight(0xef4444, 0.4, 5.5);
  emergencyBeaconLight.position.set(0, 2.1, 0);
  emergGroup.add(emergencyBeaconLight);

  addFloorPlaque(emergGroup, 'HOTLINE DARURAT', 'Prioritas Tinggi · Ext. 911', '#ef4444', anisotropy, 1.15, 2.55);
  addClickableHitbox(emergGroup, [1.4, 2.2, 1.4], 1.1, 'emergency', clickables);
  emergGroup.position.set(-7.4, 0, 4.9);
  scene.add(emergGroup);

  // 3D. AREA PUBLIK & GATE (Ext. 105) — Dinding Terminal Gate + Telepon Analog Wall-Mount
  const gateGroup = new THREE.Group();
  addContactShadow(gateGroup, shadowTex, 2.5, 1.4);
  endpointHalos.gate = addEndpointHalo(gateGroup, 0x3b82f6, 1.4);

  const gateWall = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.35, 0.24), matChassisWhite);
  gateWall.position.y = 1.18;
  gateWall.castShadow = true;
  gateGroup.add(gateWall);

  // Gate A2 Signage on wall top
  const gateSignTex = createGateSignTexture(anisotropy);
  const gateSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.48),
    new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.35 })
  );
  gateSign.position.set(0, 2.02, 0.13);
  gateGroup.add(gateSign);

  // Wall-mount analog telephone
  const wallPhonePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.12), matSteelLight);
  wallPhonePlate.position.set(0, 1.28, 0.16);
  gateGroup.add(wallPhonePlate);

  const wallHandset = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 6, 10), matDarkPlastic);
  wallHandset.position.set(-0.04, 1.32, 0.25);
  gateGroup.add(wallHandset);

  addFloorPlaque(gateGroup, 'AREA PUBLIK & GATE', 'Analog Wall-Mount · Ext. 105', '#3b82f6', anisotropy, 1.0, 2.55);
  addClickableHitbox(gateGroup, [2.2, 2.4, 1.2], 1.2, 'gate', clickables);
  gateGroup.position.set(-7.4, 0, -4.9);
  scene.add(gateGroup);

  // 4. ZONA KANAN: 3 STASIUN JALUR NIRKABEL (WIRELESS PATH)

  // 4A. AREA TERMINAL & APRON (Ext. 201) — Base Station IP-DECT + Handset DECT Nirkabel
  const dectGroup = new THREE.Group();
  addContactShadow(dectGroup, shadowTex, 3.6, 1.9);
  endpointHalos.dect = addEndpointHalo(dectGroup, 0x06b6d4, 1.6);

  // Mast holding Base Station IP-DECT at relative x = -2.2 -> world (9.2, 0, -3.8)
  const dectMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.1, 12), matSteelLight);
  dectMast.position.set(-2.2, 1.55, 0);
  dectMast.castShadow = true;
  dectGroup.add(dectMast);

  const dectBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.18), matChassisWhite);
  dectBase.position.set(-2.2, 2.95, 0);
  dectGroup.add(dectBase);

  [-0.14, 0.14].forEach((ax, idx) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.42, 8), matDarkPlastic);
    ant.position.set(-2.2 + ax, 3.28, 0);
    ant.rotation.z = idx === 0 ? 0.22 : -0.22;
    dectGroup.add(ant);
  });

  // Apron Equipment Cart / Stand with Handset DECT Nirkabel at relative x = 0
  const cartStand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 0.78), matSafetyYellow);
  cartStand.position.set(0, 0.44, 0);
  cartStand.castShadow = true;
  dectGroup.add(cartStand);

  const dectHandset = new THREE.Group();
  const dectBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.08), matDarkPlastic);
  dectHandset.add(dectBody);
  const dectScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.7 })
  );
  dectScreen.position.set(0, 0.08, 0.044);
  dectHandset.add(dectScreen);
  const dectStub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 8), matDarkPlastic);
  dectStub.position.set(0.05, 0.26, 0);
  dectHandset.add(dectStub);
  dectHandset.position.set(0.12, 1.08, 0);
  dectHandset.rotation.x = -0.35;
  dectGroup.add(dectHandset);

  addFloorPlaque(dectGroup, 'TERMINAL & APRON', 'Handset IP-DECT · Ext. 201', '#06b6d4', anisotropy, 1.18, 2.65);
  addClickableHitbox(dectGroup, [3.2, 2.8, 1.5], 1.4, 'dect', clickables);
  dectGroup.position.set(11.4, 0, -3.8);
  scene.add(dectGroup);

  // 4B. AREA GUDANG & KANTOR LUAR (Ext. 202) — Access Point Wi-Fi + Smartphone VoWiFi
  const wifiGroup = new THREE.Group();
  addContactShadow(wifiGroup, shadowTex, 3.6, 2.0);
  endpointHalos.vowifi = addEndpointHalo(wifiGroup, 0x06b6d4, 1.6);

  // Warehouse portal overhead frame carrying ceiling AP at relative x = -1.8 -> world (9.6, 3.35, 3.4)
  const portalPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.55, 0.18), matSteelDark);
  portalPillar.position.set(-2.3, 1.77, 0);
  portalPillar.castShadow = true;
  wifiGroup.add(portalPillar);

  const portalBeam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.2), matSteelDark);
  portalBeam.position.set(-1.6, 3.5, 0);
  wifiGroup.add(portalBeam);

  // Enterprise Ceiling Wi-Fi AP (UFO disc + cyan ring)
  const apDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.12, 24), matChassisWhite);
  apDisc.position.set(-1.8, 3.38, 0);
  wifiGroup.add(apDisc);
  const apLedRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.025, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x22d3ee, emissiveIntensity: 1.5 })
  );
  apLedRing.rotation.x = Math.PI / 2;
  apLedRing.position.set(-1.8, 3.31, 0);
  wifiGroup.add(apLedRing);

  // Logistics crates + Smartphone VoWiFi stand
  const crate1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.65, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75, metalness: 0.05 })
  );
  crate1.position.set(-0.55, 0.33, -0.35);
  crate1.castShadow = true;
  wifiGroup.add(crate1);

  const logStand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.72), matSteelDark);
  logStand.position.set(0.1, 0.42, 0.05);
  logStand.castShadow = true;
  wifiGroup.add(logStand);

  const smartphone = new THREE.Group();
  const phoneFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.04), matDarkPlastic);
  smartphone.add(phoneFrame);
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.8 })
  );
  phoneScreen.position.z = 0.023;
  smartphone.add(phoneScreen);
  smartphone.position.set(0.1, 1.05, 0.05);
  smartphone.rotation.x = -0.45;
  wifiGroup.add(smartphone);

  addFloorPlaque(wifiGroup, 'GUDANG & KANTOR LUAR', 'Smartphone VoWiFi · Ext. 202', '#06b6d4', anisotropy, 1.18, 2.75);
  addClickableHitbox(wifiGroup, [3.2, 3.2, 1.6], 1.5, 'vowifi', clickables);
  wifiGroup.position.set(11.4, 0, 3.4);
  scene.add(wifiGroup);

  // 4C. LAPANGAN / AIRSIDE (Ext. 301) — Gateway Radio (RoIP) + Radio Komunikasi Portabel (HT)
  const airsideGroup = new THREE.Group();
  addContactShadow(airsideGroup, shadowTex, 3.0, 2.2);
  endpointHalos.airside = addEndpointHalo(airsideGroup, 0x06b6d4, 1.5);

  // RoIP Gateway Enclosure on mast at relative (-0.8, 0, -1.4) -> world (6.8, 0, 3.5)
  const roipMast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.65, 10), matSteelLight);
  roipMast.position.set(-0.8, 1.32, -1.4);
  roipMast.castShadow = true;
  airsideGroup.add(roipMast);

  const roipBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.32), matSteelDark);
  roipBox.position.set(-0.8, 2.1, -1.4);
  airsideGroup.add(roipBox);

  const roipWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.85, 8), matDarkPlastic);
  roipWhip.position.set(-0.8, 2.85, -1.4);
  airsideGroup.add(roipWhip);

  // Airside Operations Stand holding Rugged Handy Talkie (HT) at relative (+0.5, 0, +0.25) -> world (8.1, 0, 5.15)
  const htStand = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.88, 12), matSafetyYellow);
  htStand.position.set(0.5, 0.44, 0.25);
  htStand.castShadow = true;
  airsideGroup.add(htStand);

  const htRadio = new THREE.Group();
  const htBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.14), matDarkPlastic);
  htRadio.add(htBody);
  const htTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.15), matSafetyYellow);
  htTrim.position.y = -0.05;
  htRadio.add(htTrim);
  const htWhip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.55, 8), matDarkPlastic);
  htWhip.position.set(0.06, 0.52, 0);
  htRadio.add(htWhip);
  htRadio.position.set(0.5, 1.15, 0.25);
  htRadio.rotation.z = -0.12;
  airsideGroup.add(htRadio);

  addFloorPlaque(airsideGroup, 'LAPANGAN / AIRSIDE', 'RoIP & Radio HT · Ext. 301', '#06b6d4', anisotropy, 1.25, 2.65);
  addClickableHitbox(airsideGroup, [2.6, 2.8, 2.4], 1.3, 'airside', clickables);
  airsideGroup.position.set(7.6, 0, 4.9);
  scene.add(airsideGroup);

  return {
    callControlLeds,
    extensionMgrLeds,
    aoccBlfLeds,
    emergencyBeaconMat,
    emergencyBeaconLight,
    endpointHalos,
    clickables,
  };
}
