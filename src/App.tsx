import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Volume2, VolumeX } from 'lucide-react';
import { pabxAudio } from './audio/pabxAudio';
import { PabxViewport } from './components/PabxViewport';
import { ScenariosRightPanel } from './components/ScenariosRightPanel';
import { SimulatorLeftPanel } from './components/SimulatorLeftPanel';
import { CAMERA_PRESETS, ENDPOINT_MAP, ENDPOINTS } from './data/pabxConfig';
import {
  ActiveCallState,
  EndpointId,
  LogEntry,
  ScenarioConfig,
  ZoneId,
} from './types/pabx';

function formatTime(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export default function App() {
  const [sourceId, setSourceId] = useState<EndpointId>('gate');
  const [destinationId, setDestinationId] = useState<EndpointId>('aocc');
  const [dialBuffer, setDialBuffer] = useState<string>('');
  const [transferOpen, setTransferOpen] = useState(false);

  const [cameraPreset, setCameraPreset] = useState<ZoneId>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [focusedEndpoint, setFocusedEndpoint] = useState<EndpointId | null>(null);
  const [endpointFocusTrigger, setEndpointFocusTrigger] = useState(0);

  const [muted, setMuted] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'sim' | 'scen' | null>(null);

  const [callState, setCallState] = useState<ActiveCallState>({
    status: 'idle',
    sourceId: 'gate',
    destinationIds: ['aocc'],
    isCrossMedia: false,
    isEmergencyOverride: false,
    activeScenarioId: null,
    startedAt: null,
  });

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: formatTime(),
      level: 'info',
      message:
        'Sistem PABX Hibrida Bandara Sultan Hasanuddin (UPG) siap. Pilih ekstensi atau jalankan skenario uji coba.',
    },
  ]);

  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      pabxAudio.stopLoops();
    };
  }, [clearScheduledTimers]);

  const appendLog = useCallback((level: LogEntry['level'], message: string) => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatTime(),
        level,
        message,
      },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const handleSelectCameraPreset = useCallback((zone: ZoneId) => {
    setCameraPreset(zone);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleFocusEndpoint = useCallback((id: EndpointId) => {
    setFocusedEndpoint(id);
    setEndpointFocusTrigger((n) => n + 1);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      pabxAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectEndpoint3D = useCallback(
    (id: EndpointId) => {
      const ep = ENDPOINT_MAP[id];
      handleFocusEndpoint(id);
      if (callState.status === 'idle') {
        if (id !== sourceId) {
          setDestinationId(id);
          setDialBuffer(ep.ext);
          appendLog(
            ep.media === 'wireless' ? 'wireless' : 'signal',
            `Objek 3D dipilih sebagai Tujuan: ${ep.name} (Ext. ${ep.ext}).`
          );
        } else {
          appendLog('info', `Inspeksi perangkat pemanggil: ${ep.name} (Ext. ${ep.ext}).`);
        }
      } else {
        appendLog('info', `Inspeksi perangkat 3D: ${ep.name} · Protokol ${ep.protocol}.`);
      }
    },
    [appendLog, callState.status, handleFocusEndpoint, sourceId]
  );

  const handlePressDigit = useCallback(
    (digit: string) => {
      pabxAudio.playDtmf(digit);
      if (callState.status !== 'idle') return;

      setDialBuffer((prev) => {
        const next = prev.length >= 3 ? digit : prev + digit;
        const matched = ENDPOINTS.find((e) => e.ext === next && e.id !== sourceId);
        if (matched) {
          setDestinationId(matched.id);
          appendLog(
            matched.media === 'wireless' ? 'wireless' : 'signal',
            `Dialer mencocokkan Ext. ${matched.ext} (${matched.shortName}).`
          );
        }
        return next;
      });
    },
    [appendLog, callState.status, sourceId]
  );

  const handleBackspace = useCallback(() => {
    setDialBuffer((prev) => prev.slice(0, -1));
  }, []);

  const handleStartCall = useCallback(() => {
    if (sourceId === destinationId) return;
    clearScheduledTimers();
    setTransferOpen(false);

    const src = ENDPOINT_MAP[sourceId];
    const dst = ENDPOINT_MAP[destinationId];
    const isEmergency = sourceId === 'emergency';
    const isCrossMedia = src.media !== dst.media || isEmergency;
    const isRadioCall = src.id === 'airside' || dst.id === 'airside';

    setCallState({
      status: isEmergency ? 'emergency' : 'ringing',
      sourceId,
      destinationIds: isEmergency ? ['aocc', 'dect', 'airside'] : [destinationId],
      isCrossMedia,
      isEmergencyOverride: isEmergency,
      activeScenarioId: null,
      startedAt: Date.now(),
    });

    if (isEmergency) {
      pabxAudio.playEmergencyOverrideTone();
      appendLog(
        'emergency',
        `HOTLINE DARURAT (Ext. 911) aktif! Memicu Emergency Override ke AOCC (100), DECT (201), dan HT Airside (301).`
      );
      return;
    }

    pabxAudio.playRingbackLoop();
    const routeTag = isCrossMedia
      ? 'cross-media'
      : src.media === 'wireless'
      ? 'wireless'
      : 'signal';

    appendLog(
      routeTag,
      `Memulai panggilan: ${src.shortName} (Ext. ${src.ext}) -> ${
        src.media === 'wired' ? 'Switch MDF/IDF' : 'IP/Wi-Fi Core'
      } -> Server PABX Hibrida.`
    );

    const t1 = window.setTimeout(() => {
      if (isCrossMedia) {
        appendLog(
          'cross-media',
          `Konversi Sinyal Lintas-Media: Server PABX (Call Control) -> ${
            dst.id === 'airside'
              ? 'Gateway Radio (RoIP)'
              : dst.media === 'wireless'
              ? 'Wireless Controller / AP'
              : 'Switch LAN / MDF'
          } -> ${dst.shortName} (Ext. ${dst.ext}).`
        );
      } else {
        appendLog(
          routeTag,
          `Rute ${src.media === 'wired' ? 'Jalur Kabel' : 'Jalur Nirkabel'} diteruskan ke ${dst.shortName} (Ext. ${dst.ext}).`
        );
      }
    }, 650);

    const t2 = window.setTimeout(() => {
      pabxAudio.playConnectedTone(isRadioCall);
      setCallState((prev) => ({ ...prev, status: 'connected' }));
      appendLog(
        routeTag,
        `Panggilan Terhubung: Ext. ${src.ext} <-> Ext. ${dst.ext}${
          isRadioCall ? ' (Audio RoIP/HT Aktif)' : ''
        }.`
      );
    }, 1550);

    timersRef.current.push(t1, t2);
  }, [appendLog, clearScheduledTimers, destinationId, sourceId]);

  const handleToggleHold = useCallback(() => {
    setCallState((prev) => {
      if (prev.status === 'idle') return prev;
      const nextHold = prev.status !== 'hold';
      if (nextHold) {
        pabxAudio.playHoldBeep();
        appendLog('info', 'Panggilan ditahan (HOLD) oleh Server PABX Hibrida.');
        return { ...prev, status: 'hold' };
      } else {
        const hasRadio =
          prev.sourceId === 'airside' || prev.destinationIds.includes('airside');
        pabxAudio.playConnectedTone(hasRadio);
        appendLog('info', 'Panggilan dilanjutkan kembali dari status HOLD.');
        return { ...prev, status: 'connected' };
      }
    });
  }, [appendLog]);

  const handleExecuteTransfer = useCallback(
    (newTargetId: EndpointId) => {
      setTransferOpen(false);
      pabxAudio.playTransferTone();
      const targetEp = ENDPOINT_MAP[newTargetId];
      setDestinationId(newTargetId);

      setCallState((prev) => {
        const srcEp = ENDPOINT_MAP[prev.sourceId];
        const nextCross = srcEp.media !== targetEp.media;
        appendLog(
          nextCross ? 'cross-media' : targetEp.media === 'wireless' ? 'wireless' : 'signal',
          `Transfer Panggilan (Call Control PABX): dialihkan ke ${targetEp.shortName} (Ext. ${targetEp.ext}).`
        );
        return {
          ...prev,
          status: 'connected',
          destinationIds: [newTargetId],
          isCrossMedia: nextCross,
        };
      });
    },
    [appendLog]
  );

  const handleEndCall = useCallback(() => {
    clearScheduledTimers();
    pabxAudio.playHangup();
    setTransferOpen(false);
    setCallState((prev) => ({
      ...prev,
      status: 'idle',
      isCrossMedia: false,
      isEmergencyOverride: false,
      activeScenarioId: null,
      startedAt: null,
    }));
    appendLog('info', 'Panggilan diakhiri. Kanal kabel dan nirkabel kembali siaga.');
  }, [appendLog, clearScheduledTimers]);

  const handleRunScenario = useCallback(
    (scenario: ScenarioConfig) => {
      clearScheduledTimers();
      setTransferOpen(false);
      setSourceId(scenario.sourceId);
      setDestinationId(scenario.destinationIds[0]);
      setDialBuffer(ENDPOINT_MAP[scenario.destinationIds[0]].ext);

      handleSelectCameraPreset(scenario.cameraPreset);

      const src = ENDPOINT_MAP[scenario.sourceId];
      const dsts = scenario.destinationIds.map((id) => ENDPOINT_MAP[id]);
      const isCrossMedia =
        scenario.isEmergency || dsts.some((d) => d.media !== src.media);
      const isRadio =
        scenario.sourceId === 'airside' || scenario.destinationIds.includes('airside');

      setCallState({
        status: scenario.isEmergency ? 'emergency' : 'ringing',
        sourceId: scenario.sourceId,
        destinationIds: scenario.destinationIds,
        isCrossMedia,
        isEmergencyOverride: scenario.isEmergency,
        activeScenarioId: scenario.id,
        startedAt: Date.now(),
      });

      if (scenario.isEmergency) {
        pabxAudio.playEmergencyOverrideTone();
      } else {
        pabxAudio.playRingbackLoop();
      }

      scenario.steps.forEach((step, idx) => {
        const timerId = window.setTimeout(() => {
          appendLog(step.level, step.message);
          if (idx === scenario.steps.length - 1 && !scenario.isEmergency) {
            pabxAudio.playConnectedTone(isRadio);
            setCallState((prev) => ({ ...prev, status: 'connected' }));
          }
        }, step.delayMs);
        timersRef.current.push(timerId);
      });
    },
    [appendLog, clearScheduledTimers, handleSelectCameraPreset]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b111e] text-slate-100">
      {/* 3D Interactive Three.js Viewport */}
      <PabxViewport
        callState={callState}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        focusedEndpoint={focusedEndpoint}
        endpointFocusTrigger={endpointFocusTrigger}
        onSelectEndpoint3D={handleSelectEndpoint3D}
      />

      {/* HUD Overlay Layer (pointer-events-none wrapper so 3D drag/zoom works everywhere between panels) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3.5 sm:p-4">
        {/* TOP HEADER & CAMERA PRESETS */}
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0c1322]/92 border border-slate-700/60 px-4 py-2.5 shadow-xl">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-50 truncate">
              SIMULASI 3D SISTEM PABX HIBRIDA BANDARA (UPG)
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Bandara Internasional Sultan Hasanuddin · Arsitektur Jalur Kabel, Server PABX &amp; Nirkabel
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              <span className="text-slate-400">Pembuat:</span>{' '}
              <span className="font-semibold text-sky-300">BAIQ SITI FATIMAH AZZAHRAH</span>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">Dosen Pengampu:</span>{' '}
              <span className="font-semibold text-slate-100">FACHRUN HIDAYAT A.Md.T</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CAMERA_PRESETS.map((preset) => {
              const active = cameraPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCameraPreset(preset.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700/70'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <div className="h-5 w-px bg-slate-700 mx-1 hidden sm:block" />

            <button
              type="button"
              onClick={handleToggleMute}
              title={muted ? 'Aktifkan Audio Simulasi' : 'Bisukan Audio Simulasi'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700/70 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
              <span className="hidden md:inline">{muted ? 'Bisukan' : 'Audio'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHudVisible((v) => !v)}
              title={hudVisible ? 'Sembunyikan Panel Kontrol' : 'Tampilkan Panel Kontrol'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700/70 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {hudVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-sky-400" />}
              <span className="hidden md:inline">{hudVisible ? 'Mode Fokus 3D' : 'Tampilkan Panel'}</span>
            </button>
          </div>
        </header>

        {/* MIDDLE LEFT & RIGHT PANELS (Center 3D Viewport stays completely unobstructed) */}
        {hudVisible && (
          <div className="flex-1 flex items-start justify-between gap-4 my-3 min-h-0">
            <div className="hidden lg:block">
              <SimulatorLeftPanel
                sourceId={sourceId}
                destinationId={destinationId}
                dialBuffer={dialBuffer}
                callState={callState}
                transferOpen={transferOpen}
                onChangeSource={(id) => {
                  setSourceId(id);
                  if (id === destinationId) {
                    const fallback = ENDPOINTS.find((e) => e.id !== id);
                    if (fallback) setDestinationId(fallback.id);
                  }
                }}
                onChangeDestination={(id) => {
                  setDestinationId(id);
                  setDialBuffer(ENDPOINT_MAP[id].ext);
                }}
                onPressDigit={handlePressDigit}
                onBackspace={handleBackspace}
                onStartCall={handleStartCall}
                onToggleHold={handleToggleHold}
                onToggleTransferOpen={() => setTransferOpen((o) => !o)}
                onExecuteTransfer={handleExecuteTransfer}
                onEndCall={handleEndCall}
                onFocusEndpoint={handleFocusEndpoint}
              />
            </div>

            {/* Mobile / Tablet compact toggle buttons & active drawer */}
            <div className="lg:hidden flex flex-col gap-2 w-full">
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileDrawer((d) => (d === 'sim' ? null : 'sim'))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    mobileDrawer === 'sim'
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'bg-[#0c1322]/92 border-slate-700/60 text-slate-200'
                  }`}
                >
                  {mobileDrawer === 'sim' ? 'Tutup Simulator' : 'Simulator Panggilan'}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileDrawer((d) => (d === 'scen' ? null : 'scen'))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    mobileDrawer === 'scen'
                      ? 'bg-sky-600 border-sky-500 text-white'
                      : 'bg-[#0c1322]/92 border-slate-700/60 text-slate-200'
                  }`}
                >
                  {mobileDrawer === 'scen' ? 'Tutup Skenario' : 'Skenario & Log'}
                </button>
              </div>
              {mobileDrawer === 'sim' && (
                <SimulatorLeftPanel
                  sourceId={sourceId}
                  destinationId={destinationId}
                  dialBuffer={dialBuffer}
                  callState={callState}
                  transferOpen={transferOpen}
                  onChangeSource={(id) => {
                    setSourceId(id);
                    if (id === destinationId) {
                      const fallback = ENDPOINTS.find((e) => e.id !== id);
                      if (fallback) setDestinationId(fallback.id);
                    }
                  }}
                  onChangeDestination={(id) => {
                    setDestinationId(id);
                    setDialBuffer(ENDPOINT_MAP[id].ext);
                  }}
                  onPressDigit={handlePressDigit}
                  onBackspace={handleBackspace}
                  onStartCall={handleStartCall}
                  onToggleHold={handleToggleHold}
                  onToggleTransferOpen={() => setTransferOpen((o) => !o)}
                  onExecuteTransfer={handleExecuteTransfer}
                  onEndCall={handleEndCall}
                  onFocusEndpoint={handleFocusEndpoint}
                />
              )}
              {mobileDrawer === 'scen' && (
                <ScenariosRightPanel
                  activeScenarioId={callState.activeScenarioId}
                  logs={logs}
                  onRunScenario={handleRunScenario}
                  onClearLogs={() => setLogs([])}
                />
              )}
            </div>

            <div className="hidden lg:block">
              <ScenariosRightPanel
                activeScenarioId={callState.activeScenarioId}
                logs={logs}
                onRunScenario={handleRunScenario}
                onClearLogs={() => setLogs([])}
              />
            </div>
          </div>
        )}

        {/* BOTTOM INTERACTIVE LEGEND BAR */}
        <footer className="pointer-events-auto self-center flex flex-wrap items-center justify-center gap-4 sm:gap-6 rounded-xl bg-[#0c1322]/92 border border-slate-700/60 px-4 py-2 shadow-xl text-xs">
          <button
            type="button"
            onClick={() => handleSelectCameraPreset('wired')}
            className="flex items-center gap-2 text-slate-200 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-mono-tabular font-bold text-blue-400 tracking-tighter">
              ━━━
            </span>
            <span>Jalur Kabel (Wired)</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCameraPreset('wireless')}
            className="flex items-center gap-2 text-slate-200 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-mono-tabular font-bold text-cyan-400 tracking-tighter">
              ┈┈┈
            </span>
            <span>Jalur Nirkabel (Wireless)</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectCameraPreset('overview')}
            className="flex items-center gap-2 text-slate-200 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="font-mono-tabular font-bold text-red-400 tracking-tighter">
              ━━━
            </span>
            <span>Panggilan Lintas-Media (Cross-Media Call)</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
