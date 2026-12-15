import {
  ArrowRightLeft,
  Delete,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Radio,
} from 'lucide-react';
import { ENDPOINT_MAP, ENDPOINTS } from '../data/pabxConfig';
import { ActiveCallState, EndpointId } from '../types/pabx';

interface SimulatorLeftPanelProps {
  sourceId: EndpointId;
  destinationId: EndpointId;
  dialBuffer: string;
  callState: ActiveCallState;
  transferOpen: boolean;
  onChangeSource: (id: EndpointId) => void;
  onChangeDestination: (id: EndpointId) => void;
  onPressDigit: (digit: string) => void;
  onBackspace: () => void;
  onStartCall: () => void;
  onToggleHold: () => void;
  onToggleTransferOpen: () => void;
  onExecuteTransfer: (newTargetId: EndpointId) => void;
  onEndCall: () => void;
  onFocusEndpoint: (id: EndpointId) => void;
}

const DIAL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export function SimulatorLeftPanel({
  sourceId,
  destinationId,
  dialBuffer,
  callState,
  transferOpen,
  onChangeSource,
  onChangeDestination,
  onPressDigit,
  onBackspace,
  onStartCall,
  onToggleHold,
  onToggleTransferOpen,
  onExecuteTransfer,
  onEndCall,
  onFocusEndpoint,
}: SimulatorLeftPanelProps) {
  const isBusy = callState.status !== 'idle';
  const isHold = callState.status === 'hold';
  const sourceEp = ENDPOINT_MAP[sourceId];
  const destEp = ENDPOINT_MAP[destinationId];
  const willCrossMedia = sourceEp.media !== destEp.media || sourceId === 'emergency';

  const statusLabelMap: Record<ActiveCallState['status'], string> = {
    idle: 'Siaga',
    dialing: 'Memanggil',
    ringing: 'Berdering',
    connected: 'Terhubung',
    hold: 'Ditahan (Hold)',
    transferring: 'Mengalihkan',
    emergency: 'Siaran Darurat',
  };

  return (
    <aside
      aria-label="Simulator Panggilan dan Pemilihan Ekstensi"
      className="pointer-events-auto w-[308px] max-h-[calc(100vh-146px)] flex flex-col rounded-xl bg-[#0c1322]/92 border border-slate-700/60 shadow-2xl overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 leading-tight">
            Simulator Panggilan
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Ekstensi Kabel &amp; Nirkabel
          </p>
        </div>
        <span
          className={`text-xs font-medium font-mono-tabular ${
            callState.isEmergencyOverride && isBusy
              ? 'text-red-400'
              : isBusy
              ? 'text-cyan-400'
              : 'text-slate-400'
          }`}
        >
          {statusLabelMap[callState.status]}
        </span>
      </div>

      <div className="p-3.5 space-y-3 overflow-y-auto hud-scroll">
        {/* Source Selector */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="source-select"
              className="text-xs font-medium text-slate-300"
            >
              Perangkat Pemanggil (Source)
            </label>
            <button
              type="button"
              onClick={() => onFocusEndpoint(sourceId)}
              className="text-[11px] text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Fokus 3D
            </button>
          </div>
          <select
            id="source-select"
            value={sourceId}
            disabled={isBusy}
            onChange={(e) => onChangeSource(e.target.value as EndpointId)}
            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500 disabled:opacity-60"
          >
            {ENDPOINTS.map((ep) => (
              <option key={ep.id} value={ep.id}>
                Ext. {ep.ext} · {ep.shortName} ({ep.media === 'wired' ? 'Kabel' : 'Nirkabel'})
              </option>
            ))}
          </select>
        </div>

        {/* Destination Selector */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="dest-select"
              className="text-xs font-medium text-slate-300"
            >
              Perangkat Tujuan (Destination)
            </label>
            <button
              type="button"
              onClick={() => onFocusEndpoint(destinationId)}
              className="text-[11px] text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Fokus 3D
            </button>
          </div>
          <select
            id="dest-select"
            value={destinationId}
            disabled={isBusy}
            onChange={(e) => onChangeDestination(e.target.value as EndpointId)}
            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 disabled:opacity-60"
          >
            {ENDPOINTS.map((ep) => (
              <option key={ep.id} value={ep.id} disabled={ep.id === sourceId}>
                Ext. {ep.ext} · {ep.shortName} ({ep.media === 'wired' ? 'Kabel' : 'Nirkabel'})
              </option>
            ))}
          </select>
        </div>

        {/* Route summary bar */}
        <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-2 text-xs">
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-mono-tabular">
              Ext. {sourceEp.ext} &rarr;{' '}
              {callState.isEmergencyOverride && isBusy
                ? '100, 201, 301'
                : `Ext. ${destEp.ext}`}
            </span>
            <span
              className={`font-medium ${
                willCrossMedia ? 'text-red-400' : sourceEp.media === 'wireless' ? 'text-cyan-400' : 'text-blue-400'
              }`}
            >
              {willCrossMedia
                ? 'Lintas-Media'
                : sourceEp.media === 'wireless'
                ? 'Nirkabel'
                : 'Jalur Kabel'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            {sourceEp.protocol} &rarr; {destEp.protocol}
          </p>
        </div>

        {/* Interactive Keypad Dialer */}
        <div className="rounded-lg bg-slate-900/75 border border-slate-800 p-2.5">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] text-slate-400">Dialer Ekstensi</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-tabular text-sm font-semibold text-slate-100 tracking-wider">
                {dialBuffer || destEp.ext}
              </span>
              <button
                type="button"
                onClick={onBackspace}
                title="Hapus digit"
                className="p-1 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <Delete className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {DIAL_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onPressDigit(key)}
                className="h-8 rounded-md bg-slate-800/90 hover:bg-slate-700 active:bg-slate-600 border border-slate-700/70 text-xs font-mono-tabular font-medium text-slate-100 transition-colors"
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Call Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isBusy || sourceId === destinationId}
            onClick={onStartCall}
            className="flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Mulai Panggilan</span>
          </button>

          <button
            type="button"
            disabled={!isBusy}
            onClick={onEndCall}
            className="flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>Akhiri Panggilan</span>
          </button>

          <button
            type="button"
            disabled={!isBusy || callState.isEmergencyOverride}
            onClick={onToggleHold}
            className={`flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isHold
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-200 disabled:opacity-45'
            }`}
          >
            {isHold ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isHold ? 'Lanjutkan' : 'Hold'}</span>
          </button>

          <button
            type="button"
            disabled={!isBusy || callState.isEmergencyOverride}
            onClick={onToggleTransferOpen}
            className={`flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              transferOpen
                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                : 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-200 disabled:opacity-45'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Transfer</span>
          </button>
        </div>

        {/* Inline Transfer Extension Drawer */}
        {transferOpen && isBusy && (
          <div className="rounded-lg bg-slate-900 border border-cyan-700/60 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-300">
              <Radio className="w-3.5 h-3.5" />
              <span>Alihkan Panggilan ke Ekstensi:</span>
            </div>
            <div className="grid grid-cols-1 gap-1 max-h-32 overflow-y-auto hud-scroll">
              {ENDPOINTS.filter(
                (ep) => ep.id !== sourceId && !callState.destinationIds.includes(ep.id)
              ).map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onExecuteTransfer(ep.id)}
                  className="text-left px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center justify-between transition-colors"
                >
                  <span className="truncate">{ep.shortName}</span>
                  <span className="font-mono-tabular text-cyan-400 ml-2">
                    Ext. {ep.ext}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
