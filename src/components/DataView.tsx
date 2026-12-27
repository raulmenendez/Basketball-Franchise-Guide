import { Compass, Database, FolderOpen, ImagePlus, Images } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { ERA, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { MyTeamSetting } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { LeagueLedgerState } from '../types/nba';
import { isTeamActiveInSeason } from '../utils/rosterEngine';
import { BackupButtons } from './BackupActions';
import { CrestEditor } from './CrestEditor';
import { MovePlayer } from './LineupPhoto';
import { LogoImporter } from './LogoImporter';
import { SyncPhotosButton } from './SyncPhotos';
import { TeamCrest } from './TeamCrest';

interface DataViewProps {
  state: LeagueLedgerState;
  onSetDay: (day: string) => void;
  onMovePlayer: MovePlayer;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onOpenEraSetup: () => void;
}

function Card({ icon: Icon, title, aside, children }: { icon: typeof Database; title: string; aside?: string; children: ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
          <Icon className="w-4 h-4 shrink-0 self-center text-red-700" aria-hidden="true" />
          {title}
        </h2>
        {aside && <span className="text-xs text-slate-500">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * «Data and league», as in the hockey and baseball guides: everything you bring into the app
 * (logos, photos of your save, backups) and your league's teams, one tap from the menu.
 */
export function DataView({ state, onSetDay, onMovePlayer, onExportJson, onImportJson, onOpenEraSetup }: DataViewProps) {
  const { t } = usePrefs();
  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <div className="text-xs font-medium text-slate-500 mb-1">{t(ERA.name)}</div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{t('Data and league')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('Import logos, photos and backups, and set up the teams of your league.')}</p>
      </div>

      <Card icon={ImagePlus} title={t('Team logos')} aside={t('Stored on this device')}>
        <LogoImporter />
      </Card>

      <Card icon={Images} title={t('Photos of your save')}>
        <SyncPhotosButton state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} />
      </Card>

      <Card icon={FolderOpen} title={t('Backup of your save')} aside={t(ERA.name)}>
        <p className="text-xs text-slate-600 leading-relaxed">
          {t('Moves, Agenda day, team and your games and results of every season.')}{' '}
          {t('Importing a backup replaces the save of this era.')}
        </p>
        <div className="sm:max-w-sm">
          <BackupButtons onExportJson={onExportJson} onImportJson={onImportJson} />
        </div>
      </Card>

      <Card icon={Database} title={t('Teams of your league')} aside={state.activeSeason}>
        <div className="sm:max-w-sm">
          <MyTeamSetting />
        </div>
        <TeamCrests season={state.activeSeason} />
      </Card>

      <button
        type="button"
        onClick={onOpenEraSetup}
        className="inline-flex items-center gap-1.5 min-h-10 px-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
        {t('Looking for the MyNBA settings and sliders? They are in Era Setup.')}
      </button>
    </div>
  );
}

/** Every team's crest; tap one to put your own image on it. */
function TeamCrests({ season }: { season: LeagueLedgerState['activeSeason'] }) {
  const { t } = usePrefs();
  const { getLook, fullName } = useTeamLook();
  const [picked, setPicked] = useState<string | null>(null);
  const teams = useMemo(
    () => TEAMS.filter((tm) => isTeamActiveInSeason(tm.id, season)).sort((a, b) => fullName(a.id).localeCompare(fullName(b.id))),
    [season, fullName]
  );
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-600">{t('Tap a team to change its crest.')}</p>
      <ul className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-1.5">
        {teams.map(({ id }) => {
          const on = id === picked;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => setPicked(on ? null : id)}
                aria-pressed={on}
                aria-label={fullName(id)}
                title={fullName(id)}
                className={`w-full flex flex-col items-center gap-1 py-2 rounded-lg border cursor-pointer transition-colors ${
                  on ? 'border-brand-orange bg-slate-50 ring-2 ring-brand-orange/30' : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                <TeamCrest teamId={id} season={season} size="sm" />
                <span className="font-mono text-[10.5px] text-slate-600">{getLook(id)?.abbr ?? id}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {picked && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" aria-live="polite">
          <div className="text-sm font-semibold text-slate-900">{fullName(picked)}</div>
          <CrestEditor key={picked} teamId={picked} />
        </div>
      )}
    </div>
  );
}
