import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildEndpointStaticSegments,
  CAMERA_PRESETS,
  ENDPOINTS,
  HUB_ANCHORS,
  resolveActiveCallRoutes,
} from '../data/pabxConfig';
import { ActiveCallState, EndpointId, RouteSegment, ZoneId } from '../types/pabx';
import { buildAirportDioramaScene, SceneModelHandles } from './models';

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3Dir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

interface PacketSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  curveIndex: number;
  offset: number;
  speed: number;
}

interface WaveRingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  origin: THREE.Vector3;
  target: THREE.Vector3;
  phase: number;
  active: boolean;
  isRed: boolean;
}

export class PabxSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private handles: SceneModelHandles;
  private staticGroup = new THREE.Group();
  private activeRouteGroup = new THREE.Group();
  private activeCurves: { curve: THREE.CatmullRomCurve3; visualType: RouteSegment['visualType'] }[] = [];
  private activeRouteMaterials: THREE.Material[] = [];
  private activeRouteGeometries: THREE.BufferGeometry[] = [];

  private packetPool: PacketSlot[] = [];
  private waveRingPool: WaveRingSlot[] = [];

  private currentCall: ActiveCallState = {
    status: 'idle',
    sourceId: 'gate',
    destinationIds: ['aocc'],
    isCrossMedia: false,
    isEmergencyOverride: false,
    activeScenarioId: null,
    startedAt: null,
  };

  private transitionActive = false;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private lastHoverCheck = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private onEndpointClick?: (id: EndpointId) => void;

  constructor(container: HTMLElement, onEndpointClick?: (id: EndpointId) => void) {
    this.container = container;
    this.onEndpointClick = onEndpointClick;

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Fog
    this.scene = new THREE.Scene();
    const bgHex = 0x0b111e;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.0155);

    // Studio environment reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 4. Camera & OrbitControls
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, aspect, 0.2, 140);
    const overview = CAMERA_PRESETS[0];
    this.camera.position.set(...overview.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...overview.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 38;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minAzimuthAngle = -Math.PI * 0.65;
    this.controls.maxAzimuthAngle = Math.PI * 0.65;

    this.controls.addEventListener('start', () => {
      // Cancel scripted preset transition immediately on user drag/zoom
      this.transitionActive = false;
    });

    // 5. Three-Point Warm/Cool Lighting Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(12, 22, 14);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -19;
    keyLight.shadow.camera.right = 19;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-14, 12, -14);
    this.scene.add(rimLight);

    // 6. Build Airport Diorama & Procedural Hardware Models
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.handles = buildAirportDioramaScene(this.scene, this.isSoftwareGl, maxAnisotropy);

    // 7. Build Static Cable & Wireless Conduit Infrastructure
    this.scene.add(this.staticGroup);
    this.scene.add(this.activeRouteGroup);
    this.buildStaticInfrastructure();

    // 8. Initialize Pre-allocated Signal Packet & Torus Wave Pools
    this.initPools();

    // 9. Pre-compile shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 10. Events
    this.raycaster.layers.set(1);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    // Start loop
    this.tick();
  }

  private buildStaticInfrastructure() {
    // Core trunk glowing pipes: PABX <-> MDF (left) & PABX <-> IP/WiFi (right)
    const leftTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...HUB_ANCHORS.pabxLeftPort),
      new THREE.Vector3(-2.6, 1.4, -1.2),
      new THREE.Vector3(...HUB_ANCHORS.mdfSwitch),
    ]);
    const leftTrunkMesh = new THREE.Mesh(
      new THREE.TubeGeometry(leftTrunkCurve, 28, 0.085, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    this.staticGroup.add(leftTrunkMesh);

    const rightTrunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...HUB_ANCHORS.pabxRightPort),
      new THREE.Vector3(2.6, 1.4, -1.2),
      new THREE.Vector3(...HUB_ANCHORS.ipWifiCore),
    ]);
    const rightTrunkMesh = new THREE.Mesh(
      new THREE.TubeGeometry(rightTrunkCurve, 28, 0.085, 10, false),
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    this.staticGroup.add(rightTrunkMesh);

    // Build baseline paths for all 7 endpoints
    ENDPOINTS.forEach((ep) => {
      const segs = buildEndpointStaticSegments(ep);
      segs.forEach((seg) => {
        const vecs = seg.points.map((p) => new THREE.Vector3(...p));
        const curve = new THREE.CatmullRomCurve3(vecs);

        if (seg.kind === 'wired') {
          const tubeColor =
            ep.id === 'emergency' ? 0x991b1b : ep.media === 'wired' ? 0x1d4ed8 : 0x0e7490;
          const tubeEmissive =
            ep.id === 'emergency' ? 0x450a0a : ep.media === 'wired' ? 0x1e3a8a : 0x164e63;
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 36, 0.048, 8, false),
            new THREE.MeshStandardMaterial({
              color: tubeColor,
              emissive: tubeEmissive,
              emissiveIntensity: 0.28,
              roughness: 0.38,
              metalness: 0.3,
            })
          );
          this.staticGroup.add(tube);
        } else {
          // Baseline subtle cyan dashed wireless trajectory
          const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
          const lineMat = new THREE.LineDashedMaterial({
            color: 0x22d3ee,
            dashSize: 0.22,
            gapSize: 0.14,
            transparent: true,
            opacity: 0.45,
          });
          const line = new THREE.Line(lineGeo, lineMat);
          line.computeLineDistances();
          this.staticGroup.add(line);
        }
      });
    });
  }

  private initPools() {
    // Pool of 28 glowing data-packet orbs
    const sphereGeo = new THREE.SphereGeometry(0.115, 14, 14);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.packetPool.push({
        mesh,
        mat,
        curveIndex: 0,
        offset: (i % 4) / 4,
        speed: 0.45,
      });
    }

    // Pool of 12 expanding wireless Torus wave rings
    const torusGeo = new THREE.TorusGeometry(0.28, 0.028, 10, 32);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(torusGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.waveRingPool.push({
        mesh,
        mat,
        origin: new THREE.Vector3(),
        target: new THREE.Vector3(),
        phase: (i % 3) / 3,
        active: false,
        isRed: false,
      });
    }
  }

  private clearActiveRoutes() {
    while (this.activeRouteGroup.children.length > 0) {
      this.activeRouteGroup.remove(this.activeRouteGroup.children[0]);
    }
    this.activeRouteGeometries.forEach((g) => g.dispose());
    this.activeRouteMaterials.forEach((m) => m.dispose());
    this.activeRouteGeometries = [];
    this.activeRouteMaterials = [];
    this.activeCurves = [];

    this.packetPool.forEach((p) => {
      p.mesh.visible = false;
    });
    this.waveRingPool.forEach((w) => {
      w.active = false;
      w.mesh.visible = false;
    });
  }

  public updateCallState(nextCall: ActiveCallState) {
    this.currentCall = nextCall;
    this.clearActiveRoutes();

    // Reset halos
    (Object.keys(this.handles.endpointHalos) as EndpointId[]).forEach((id) => {
      const halo = this.handles.endpointHalos[id];
      const baseColor = id === 'emergency' ? 0xef4444 : id === 'dect' || id === 'vowifi' || id === 'airside' ? 0x06b6d4 : 0x3b82f6;
      halo.color.setHex(baseColor);
      halo.emissive.setHex(baseColor);
      halo.emissiveIntensity = 0.12;
      halo.opacity = 0.22;
    });

    // Highlight selected source & destination halos
    const isActive = nextCall.status !== 'idle';
    const isCrossOrEmergency = nextCall.isCrossMedia || nextCall.isEmergencyOverride;

    const highlightEndpoint = (id: EndpointId, roleColor: number) => {
      const halo = this.handles.endpointHalos[id];
      if (!halo) return;
      halo.color.setHex(roleColor);
      halo.emissive.setHex(roleColor);
      halo.emissiveIntensity = isActive ? 1.25 : 0.45;
      halo.opacity = isActive ? 0.72 : 0.42;
    };

    highlightEndpoint(nextCall.sourceId, isCrossOrEmergency && isActive ? 0xef4444 : 0x60a5fa);
    nextCall.destinationIds.forEach((dId) => {
      highlightEndpoint(dId, isCrossOrEmergency && isActive ? 0xef4444 : 0x22d3ee);
    });

    if (!isActive) return;

    const { segments } = resolveActiveCallRoutes(
      nextCall.sourceId,
      nextCall.destinationIds,
      nextCall.isEmergencyOverride
    );

    const waveEmitters: { origin: [number, number, number]; target: [number, number, number]; isRed: boolean }[] = [];

    segments.forEach((seg) => {
      const vecs = seg.points.map((p) => new THREE.Vector3(...p));
      const curve = new THREE.CatmullRomCurve3(vecs);
      this.activeCurves.push({ curve, visualType: seg.visualType });

      const colorHex =
        seg.visualType === 'cross-media'
          ? 0xef4444
          : seg.visualType === 'wireless'
          ? 0x06b6d4
          : 0x3b82f6;

      if (seg.kind === 'wired') {
        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.088, 10, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 1.15,
          roughness: 0.2,
          transparent: true,
          opacity: nextCall.status === 'hold' ? 0.45 : 0.92,
        });
        this.activeRouteGeometries.push(tubeGeo);
        this.activeRouteMaterials.push(tubeMat);
        this.activeRouteGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      } else {
        // Active luminous wireless dashed arc
        const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
        const lineMat = new THREE.LineDashedMaterial({
          color: seg.visualType === 'cross-media' ? 0xf87171 : 0x22d3ee,
          dashSize: 0.26,
          gapSize: 0.14,
          transparent: true,
          opacity: nextCall.status === 'hold' ? 0.4 : 0.98,
        });
        this.activeRouteGeometries.push(lineGeo);
        this.activeRouteMaterials.push(lineMat);
        const line = new THREE.Line(lineGeo, lineMat);
        line.computeLineDistances();
        this.activeRouteGroup.add(line);
      }

      if (seg.emitWaves) {
        waveEmitters.push({
          origin: seg.emitWaves.origin,
          target: seg.emitWaves.target,
          isRed: seg.visualType === 'cross-media',
        });
      }
    });

    // Assign packet pool across active curves
    if (this.activeCurves.length > 0 && nextCall.status !== 'hold') {
      this.packetPool.forEach((slot, idx) => {
        const cIdx = idx % this.activeCurves.length;
        const cItem = this.activeCurves[cIdx];
        slot.curveIndex = cIdx;
        slot.offset = (Math.floor(idx / this.activeCurves.length) * 0.34) % 1;
        slot.speed = nextCall.isEmergencyOverride ? 0.85 : 0.56;
        const hex =
          cItem.visualType === 'cross-media'
            ? 0xfca5a5
            : cItem.visualType === 'wireless'
            ? 0x67e8f9
            : 0x93c5fd;
        slot.mat.color.setHex(hex);
        slot.mesh.visible = true;
      });
    }

    // Assign wireless wave ring emitters (up to 3 emitters x 3 rings each)
    let ringIdx = 0;
    waveEmitters.forEach((em) => {
      for (let k = 0; k < 3 && ringIdx < this.waveRingPool.length; k++) {
        const slot = this.waveRingPool[ringIdx++];
        slot.origin.set(...em.origin);
        slot.target.set(...em.target);
        slot.phase = k / 3;
        slot.isRed = em.isRed;
        slot.mat.color.setHex(em.isRed ? 0xef4444 : 0x22d3ee);
        slot.active = true;
        slot.mesh.visible = true;
      }
    });
  }

  public focusCameraPreset(zoneId: ZoneId) {
    const preset = CAMERA_PRESETS.find((p) => p.id === zoneId);
    if (!preset) return;
    _camTargetPos.set(...preset.position);
    _camTargetLook.set(...preset.target);
    this.transitionActive = true;
  }

  public focusEndpoint(endpointId: EndpointId) {
    const ep = ENDPOINTS.find((e) => e.id === endpointId);
    if (!ep) return;
    _camTargetPos.set(...ep.cameraFocus.position);
    _camTargetLook.set(...ep.cameraFocus.target);
    this.transitionActive = true;
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Ignore orbit drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.handles.clickables, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.endpointId as EndpointId | undefined;
      if (id && this.onEndpointClick) {
        this.onEndpointClick(id);
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.handles.clickables, false);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // 1. Exponential camera preset transition
    if (this.transitionActive) {
      const lambda = 4.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, lambda, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, lambda, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, lambda, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTargetLook.x, lambda, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTargetLook.y, lambda, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTargetLook.z, lambda, delta);

      const distPos = this.camera.position.distanceToSquared(_camTargetPos);
      const distTarget = this.controls.target.distanceToSquared(_camTargetLook);
      if (distPos < 0.004 && distTarget < 0.004) {
        this.transitionActive = false;
      }
    }

    this.controls.update();

    // 2. Animate Server PABX Rack Module LEDs & AOCC BLF Matrix
    const isEmergency = this.currentCall.isEmergencyOverride && this.currentCall.status !== 'idle';
    const isBusy = this.currentCall.status !== 'idle';

    this.handles.callControlLeds.forEach((led, idx) => {
      if (isEmergency) {
        const flash = Math.sin(elapsed * 14 + idx) > 0 ? 2.4 : 0.3;
        led.color.setHex(0xef4444);
        led.emissive.setHex(0xef4444);
        led.emissiveIntensity = flash;
      } else {
        led.color.setHex(idx % 2 === 0 ? 0x22c55e : 0x3b82f6);
        led.emissive.setHex(idx % 2 === 0 ? 0x22c55e : 0x3b82f6);
        led.emissiveIntensity = isBusy ? 0.9 + Math.sin(elapsed * 8 + idx * 0.9) * 0.8 : 0.75 + Math.sin(elapsed * 2 + idx) * 0.35;
      }
    });

    this.handles.extensionMgrLeds.forEach((led, idx) => {
      if (isEmergency) {
        led.emissive.setHex(0xf97316);
        led.emissiveIntensity = 1.2 + Math.sin(elapsed * 12 + idx) * 0.9;
      } else {
        led.emissive.setHex(0x06b6d4);
        led.emissiveIntensity = isBusy ? 0.95 + Math.cos(elapsed * 9 + idx) * 0.75 : 0.65;
      }
    });

    this.handles.aoccBlfLeds.forEach((led, idx) => {
      if (isBusy && (this.currentCall.sourceId === 'aocc' || this.currentCall.destinationIds.includes('aocc'))) {
        led.emissive.setHex(isEmergency ? 0xef4444 : 0x3b82f6);
        led.emissiveIntensity = idx < 4 ? 1.8 : 0.8 + Math.sin(elapsed * 10 + idx) * 0.6;
      } else {
        led.emissive.setHex(0x22c55e);
        led.emissiveIntensity = 0.55;
      }
    });

    // 3. Emergency Beacon Pulse on Hotline 911
    const emergActive =
      isBusy &&
      (this.currentCall.sourceId === 'emergency' ||
        this.currentCall.destinationIds.includes('emergency') ||
        this.currentCall.isEmergencyOverride);
    const beaconPulse = emergActive ? 1.5 + Math.sin(elapsed * 13) * 1.3 : 0.55 + Math.sin(elapsed * 2.2) * 0.2;
    this.handles.emergencyBeaconMat.emissiveIntensity = beaconPulse;
    this.handles.emergencyBeaconLight.intensity = emergActive ? 1.4 + Math.sin(elapsed * 13) * 1.1 : 0.35;

    // 4. Flashing Cross-Media Red Tube pulse
    if (this.currentCall.isCrossMedia && this.currentCall.status !== 'idle') {
      const redPulse = 0.85 + Math.sin(elapsed * 10) * 0.55;
      this.activeRouteMaterials.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.emissiveIntensity = redPulse;
        }
      });
    }

    // 5. Move Signal Data Packets along active curves
    if (this.activeCurves.length > 0 && this.currentCall.status !== 'idle' && this.currentCall.status !== 'hold') {
      this.packetPool.forEach((slot) => {
        if (!slot.mesh.visible) return;
        const cObj = this.activeCurves[slot.curveIndex];
        if (!cObj) return;
        const t = (elapsed * slot.speed + slot.offset) % 1;
        cObj.curve.getPointAt(t, _vec3A);
        slot.mesh.position.copy(_vec3A);
      });
    }

    // 6. Animate Expanding Wireless Torus Wave Rings from Transceivers
    this.waveRingPool.forEach((ring) => {
      if (!ring.active) return;
      const speed = this.currentCall.isEmergencyOverride ? 0.95 : 0.65;
      const t = (elapsed * speed + ring.phase) % 1;
      _vec3B.lerpVectors(ring.origin, ring.target, t);
      ring.mesh.position.copy(_vec3B);

      _vec3Dir.subVectors(ring.target, ring.origin).normalize();
      _quat.setFromUnitVectors(_upAxis, _vec3Dir);
      // Torus lies in XY by default, rotate X by PI/2 so normal is +Y before orienting to _vec3Dir
      ring.mesh.quaternion.copy(_quat);
      ring.mesh.rotateX(Math.PI / 2);

      const scale = 0.55 + t * 1.85;
      ring.mesh.scale.setScalar(scale);
      ring.mat.opacity = (1 - t) * (ring.isRed ? 0.92 : 0.85);
    });

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearActiveRoutes();
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
