import { Download, RotateCcw, Upload } from 'lucide-react';
import { ChangeEvent, useRef } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { PWAInstallButton } from './PWAInstallButton';
import { CloudSyncPanel } from './CloudSync';
import { openSources } from './SourcesDialog';
import { APP_VERSION, UNOFFICIAL_NOTICE } from '../pwaUpdate';

export interface BackupActionsProps {
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetLedger: () => void;
  /** Called after any action, e.g. to close the menu that holds these buttons. */
  onDone?: () => void;
}

const btn =
  'inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap cursor-pointer';

/** Export and import the save of this era. */
export function BackupButtons({ onExportJson, onImportJson, onDone, className = btn }: Omit<BackupActionsProps, 'onResetLedger'> & { className?: string }) {
  const { t } = usePrefs();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
      onDone?.();
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => {
          onExportJson();
          onDone?.();
        }}
        className={className}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{t('Export')}</span>
      </button>
      <button type="button" onClick={() => fileInputRef.current?.click()} className={className}>
        <Upload className="w-3.5 h-3.5" />
        <span>{t('Import')}</span>
      </button>
      <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
    </div>
  );
}

/** Save note, app install, export/import of the ledger and reset of the era. */
export function BackupActions({ onExportJson, onImportJson, onResetLedger, onDone }: BackupActionsProps) {
  const { t } = usePrefs();

  return (
    <div className="space-y-2">
      <div className="text-xs text-slate-500">
        {t('2K {start} Base Rosters stay locked. Auto-saved offline.', { start: ERA.startLabel })}
      </div>
      <PWAInstallButton variant="full" />
      <CloudSyncPanel />
      <div className="text-[11px] leading-snug text-slate-500">{t('Moves, Agenda day, team and your games and results of every season.')}</div>
      <BackupButtons onExportJson={onExportJson} onImportJson={onImportJson} onDone={onDone} />
      <button
        type="button"
        onClick={() => {
          onResetLedger();
          onDone?.();
        }}
        className={`${btn.replace('border-slate-200', 'border-red-200').replace('text-slate-700', 'text-red-700').replace('hover:bg-slate-50', 'hover:bg-red-50')} w-full font-semibold transition-colors`}
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>{t('Reset {era}', { era: t(ERA.name) })}</span>
      </button>
      <div className="pt-1 text-center font-mono text-[10px] text-slate-400 tabular-nums">
        {t('Version {v}', { v: APP_VERSION })}
      </div>
      <button
        type="button"
        onClick={() => {
          openSources();
          onDone?.();
        }}
        className="block mx-auto min-h-10 px-3 text-xs font-medium text-slate-600 underline decoration-dotted underline-offset-2 hover:text-slate-900 cursor-pointer"
      >
        {t('Sources and licenses')}
      </button>
      <p className="text-center text-[10.5px] leading-snug text-slate-400">{t(UNOFFICIAL_NOTICE)}</p>
    </div>
  );
}
