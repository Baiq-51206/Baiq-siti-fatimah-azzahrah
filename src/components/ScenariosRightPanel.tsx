import { Activity, AlertTriangle, PlayCircle, Terminal } from 'lucide-react';
import { SCENARIOS } from '../data/pabxConfig';
import { LogEntry, ScenarioConfig } from '../types/pabx';

interface ScenariosRightPanelProps {
  activeScenarioId: number | null;
  logs: LogEntry[];
  onRunScenario: (scenario: ScenarioConfig) => void;
  onClearLogs: () => void;
}

export function ScenariosRightPanel({
  activeScenarioId,
  logs,
  onRunScenario,
  onClearLogs,
}: ScenariosRightPanelProps) {
  const levelColor: Record<LogEntry['level'], string> = {
    info: 'text-slate-300',
    signal: 'text-blue-400',
    wireless: 'text-cyan-400',
    'cross-media': 'text-red-400',
    emergency: 'text-red-300 font-medium',
  };

  return (
    <aside
      aria-label="Skenario Uji Coba Otomatis dan Log Pensinyalan"
      className="pointer-events-auto w-[332px] max-h-[calc(100vh-146px)] flex flex-col rounded-xl bg-[#0c1322]/92 border border-slate-700/60 shadow-2xl overflow-hidden"
    >
      {/* Preset Scenarios Section */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 leading-tight">
            Skenario Uji Coba Otomatis
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Fokus kamera &amp; rute sinyal otomatis
          </p>
        </div>
        <Activity className="w-4 h-4 text-sky-400 shrink-0" />
      </div>

      <div className="p-3 space-y-2 border-b border-slate-800 overflow-y-auto max-h-[305px] hud-scroll">
        {SCENARIOS.map((sc) => {
          const isCurrent = activeScenarioId === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onRunScenario(sc)}
              className={`w-full text-left rounded-lg p-2.5 border transition-colors ${
                isCurrent
                  ? sc.isEmergency
                    ? 'bg-red-950/70 border-red-500/80'
                    : 'bg-sky-950/70 border-sky-500/80'
                  : sc.isEmergency
                  ? 'bg-slate-900/85 hover:bg-red-950/40 border-slate-800 hover:border-red-700/60'
                  : 'bg-slate-900/85 hover:bg-slate-800/90 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 truncate">
                  {sc.isEmergency ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  ) : (
                    <PlayCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <span className="truncate">{sc.title}</span>
                </span>
                <span
                  className={`text-[11px] font-mono-tabular shrink-0 ${
                    sc.isEmergency
                      ? 'text-red-400'
                      : sc.id === 3
                      ? 'text-red-400'
                      : sc.id === 2
                      ? 'text-cyan-400'
                      : 'text-blue-400'
                  }`}
                >
                  {sc.badgeLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                {sc.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Technical Status Log Section */}
      <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
        <div className="flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-slate-400" />
          <h3 className="text-xs font-semibold text-slate-200">
            Log Pensinyalan &amp; Audio
          </h3>
        </div>
        <button
          type="button"
          onClick={onClearLogs}
          className="text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
        >
          Bersihkan
        </button>
      </div>

      <div className="flex-1 min-h-[140px] max-h-[240px] overflow-y-auto p-3 space-y-2 bg-[#080d18] hud-scroll">
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 leading-relaxed">
            Pilih ekstensi atau jalankan skenario uji coba untuk melihat alur pensinyalan PABX Hibrida.
          </p>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="text-[11px] leading-relaxed">
              <span className="font-mono-tabular text-slate-500 mr-1.5">
                [{entry.timestamp}]
              </span>
              <span className={levelColor[entry.level]}>{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
