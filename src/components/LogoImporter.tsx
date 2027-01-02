import { Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { LEAGUE } from '../leagueLogo';
import { BulkImportResult, importLogosFromZip, useBigLogo, useTeamLook } from '../teamLook';

/**
 * Button + feedback for importing team logos from a zip file.
 * Lives in the Data and league page.
 */
export function LogoImporter() {
  const { t } = usePrefs();
  const { importHistoricLogos, logoCount, clearAllLogos, teamsWithLogo, season, getLook } = useTeamLook();
  const { teamId } = useMyTeam();
  const { small } = useBigLogo(teamId ? getLook(teamId) : null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<BulkImportResult | null>(null);
  const [removing, setRemoving] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setImporting(true);
    setResult(null);
    setRemoving(false);
    try {
      const { logos, big, result: r } = await importLogosFromZip(file, (done, total) => setProgress({ done, total }));
      if (r.imported > 0 && !(await importHistoricLogos(logos, big))) {
        setResult({ ...r, imported: 0, error: t('This browser could not save the images.') });
      } else {
        setResult(r);
      }
    } catch (e) {
      setResult({ imported: 0, skipped: [], error: String(e) });
    } finally {
      setImporting(false);
      setProgress(null);
    }
  };

  return (
    <div className="cf-act">
      <input
        ref={inputRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {logoCount > 0 && (
        <p>
          <strong>{t('{n} logos loaded', { n: logoCount })}</strong>
          {' · '}
          {t('{n} of {total} teams with logo in {season}', { n: teamsWithLogo(), total: TEAMS.length, season: season ?? '' })}
        </p>
      )}
      <button type="button" disabled={importing} onClick={() => inputRef.current?.click()} className="cf-btn ui-go">
        {importing ? <Loader2 size={19} className="animate-spin" /> : <Upload size={19} />}
        {importing && progress
          ? t('Importing logos… {done} of {total}', { done: progress.done, total: progress.total })
          : t('Import team logos (.zip)')}
      </button>

      {small && !removing && !result && <p>{t('Import your ZIP again to see the logo of your team sharper at the top.')}</p>}

      {result && (
        <p role="status" className={result.error ? 'bad' : result.imported > 0 || result.league ? 'good' : ''}>
          {result.error ? (
            t('Error importing logos: {msg}', { msg: result.error })
          ) : (
            <>
              {(result.imported > 0 || !result.league) && t('{n} logos imported successfully.', { n: result.imported })}
              {result.league && `${result.imported > 0 ? ' ' : ''}${t('{league} logo saved.', { league: LEAGUE.name })}`}
              {result.skipped.length > 0 && (
                <span className="break-words">
                  {' '}
                  {t('{n} files skipped (unrecognized team name).', { n: result.skipped.length })} {result.skipped.slice(0, 5).join(', ')}
                  {result.skipped.length > 5 ? '…' : ''}
                </span>
              )}
            </>
          )}
        </p>
      )}

      {logoCount > 0 && !removing && (
        <button type="button" disabled={importing} onClick={() => setRemoving(true)} className="cf-btn danger">
          <Trash2 size={19} />
          {t('Remove all logos')}
        </button>
      )}
      {removing && logoCount > 0 && (
        <div role="alert" className="grid gap-2.5">
          <p>{t('Remove the logos from this device? They are gone from every era.')}</p>
          <div className="cf-two">
            <button
              type="button"
              onClick={() => {
                clearAllLogos();
                setResult(null);
                setRemoving(false);
              }}
              className="cf-btn danger"
            >
              {t('Yes, remove')}
            </button>
            <button type="button" onClick={() => setRemoving(false)} className="cf-btn">
              {t('Cancel')}
            </button>
          </div>
        </div>
      )}

      <details>
        <summary>{t('How to prepare the ZIP')}</summary>
        <p>
          {t('Upload a .zip with one image per logo, named team-name-from-to (years in which the season ends). One zip serves every era, including moved or renamed teams.')}
        </p>
        <ul>
          <li><code>seattle-supersonics-1996-2001.png</code></li>
          <li><code>oklahoma-city-thunder-2009-present.png</code></li>
          <li><code>kansas-city-kings-1976-1985.png</code></li>
          <li><code>chicago-bulls.png</code> {t('(no years: every season)')}</li>
        </ul>
        <p>{t('The images are saved on this device only and never uploaded to the server.')}</p>
      </details>
    </div>
  );
}
