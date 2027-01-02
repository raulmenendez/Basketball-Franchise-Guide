import { Compass } from 'lucide-react';
import { CSSProperties, useMemo, useState } from 'react';
import { ERA, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { MyTeamSetting } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { inkOn } from '../teamTheme';
import { LeagueLedgerState } from '../types/nba';
import { isTeamActiveInSeason } from '../utils/rosterEngine';
import { BackupButtons } from './BackupActions';
import { CrestEditor } from './CrestEditor';
import { MovePlayer } from './LineupPhoto';
import { LeagueLogoImporter } from './LeagueLogoImporter';
import { LogoImporter } from './LogoImporter';
import { SetupSection } from './SetupArt';
import { SyncPhotosButton } from './SyncPhotos';

interface DataViewProps {
  state: LeagueLedgerState;
  onSetDay: (day: string) => void;
  onMovePlayer: MovePlayer;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onOpenEraSetup: () => void;
}

/**
 * «Data and league», as in the hockey and baseball guides: everything you bring into the app
 * (logos, photos of your save, backups) and your league's teams, one tap from the menu.
 */
export function DataView({ state, onSetDay, onMovePlayer, onExportJson, onImportJson, onOpenEraSetup }: DataViewProps) {
  const { t, seasonLabel } = usePrefs();
  return (
    <div className="cf">
      <h1 className="ui-title">{t('Data and league')}</h1>
      <div className="cf cf-cols">
        <SetupSection title={t('Team logos')}>
          <LogoImporter />
          <LeagueLogoImporter />
        </SetupSection>
        <div className="cf">
          <SetupSection title={t('Photos of your save')}>
            <div className="cf-act">
              <p>{t('Standings, calendar, lineups and playoffs of your save, all at once')}</p>
              <SyncPhotosButton big state={state} onSetDay={onSetDay} onMovePlayer={onMovePlayer} />
            </div>
          </SetupSection>
          <SetupSection title={t('Backup of your save')} note={t(ERA.name)}>
            <div className="cf-act">
              <p>
                {t('Moves, Agenda day, team and your games and results of every season.')} {t('Importing a backup replaces the save of this era.')}
              </p>
              <BackupButtons className="cf-btn" onExportJson={onExportJson} onImportJson={onImportJson} />
            </div>
          </SetupSection>
        </div>
      </div>
      <SetupSection title={t('Teams of your league')} note={seasonLabel(state.activeSeason)}>
        <div className="cf-act">
          <MyTeamSetting />
          <p>{t('Tap a team to change its crest.')}</p>
        </div>
        <TeamCrests season={state.activeSeason} />
      </SetupSection>
      <button type="button" onClick={onOpenEraSetup} className="cf-btn">
        <Compass size={19} aria-hidden="true" />
        {t('Era Setup')}
      </button>
    </div>
  );
}

/** Every team in its colours; tap one to put your own image on it. */
function TeamCrests({ season }: { season: LeagueLedgerState['activeSeason'] }) {
  const { getLook, fullName } = useTeamLook();
  const [picked, setPicked] = useState<string | null>(null);
  const teams = useMemo(
    () => TEAMS.filter((tm) => isTeamActiveInSeason(tm.id, season)).sort((a, b) => fullName(a.id).localeCompare(fullName(b.id))),
    [season, fullName]
  );
  return (
    <>
      {picked && (
        <div className="cf-act" aria-live="polite">
          <div>
            <h3>{fullName(picked)}</h3>
            <CrestEditor key={picked} teamId={picked} />
          </div>
        </div>
      )}
      <ul className="cf-crests">
        {teams.map(({ id }) => {
          const look = getLook(id, season);
          if (!look) return null;
          const on = id === picked;
          return (
            <li key={id}>
              <button
                type="button"
                className={look.logo ? 'logo' : ''}
                onClick={() => setPicked(on ? null : id)}
                aria-pressed={on}
                aria-label={fullName(id)}
                title={fullName(id)}
                style={{ '--x': look.primary, '--y': look.secondary, '--on': inkOn(look.primary) } as CSSProperties}
              >
                {look.logo ? <img src={look.logo} alt="" draggable={false} /> : look.abbr}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
