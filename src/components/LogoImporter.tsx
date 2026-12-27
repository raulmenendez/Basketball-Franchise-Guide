import { Check, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { LEAGUE } from '../leagueLogo';
import { LeagueLogoImporter } from './LeagueLogoImporter';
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
    <div className="space-y-2">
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

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={importing}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
        >
          {importing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          {importing && progress
            ? t('Importing logos… {done} of {total}', { done: progress.done, total: progress.total })
            : t('Import team logos (.zip)')}
        </button>

        {logoCount > 0 && (
          <>
            <span className="text-xs text-slate-500">
              <ImagePlus className="w-3.5 h-3.5 inline mr-1" />
              {t('{n} logos loaded', { n: logoCount })}
              {' · '}
              {t('{n} of {total} teams with logo in {season}', { n: teamsWithLogo(), total: TEAMS.length, season: season ?? '' })}
            </span>
            {!removing && (
              <button
                type="button"
                disabled={importing}
                onClick={() => setRemoving(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-red-200 bg-white hover:bg-red-50 text-xs font-medium text-red-700 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('Remove all logos')}
              </button>
            )}
          </>
        )}
      </div>

      {small && !removing && !result && <p className="text-xs text-slate-600">{t('Import your ZIP again to see the logo of your team sharper at the top.')}</p>}

      {removing && logoCount > 0 && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-slate-700">
          <span className="basis-full sm:basis-auto">{t('Remove the logos from this device? They are gone from every era.')}</span>
          <button
            type="button"
            onClick={() => {
              clearAllLogos();
              setResult(null);
              setRemoving(false);
            }}
            className="px-3 min-h-10 sm:min-h-9 rounded-md border border-red-200 bg-white font-semibold text-red-700 cursor-pointer"
          >
            {t('Yes, remove')}
          </button>
          <button
            type="button"
            onClick={() => setRemoving(false)}
            className="px-3 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
          >
            {t('Cancel')}
          </button>
        </div>
      )}

      {result && (
        <div
          className={`text-xs rounded-md px-3 py-2 ${
            result.error
              ? 'bg-red-50 text-red-700'
              : result.imported > 0 || result.league
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
          }`}
        >
          {result.error ? (
            t('Error importing logos: {msg}', { msg: result.error })
          ) : (
            <>
              <Check className="w-3.5 h-3.5 inline mr-1" />
              {(result.imported > 0 || !result.league) && t('{n} logos imported successfully.', { n: result.imported })}
              {result.league && `${result.imported > 0 ? ' ' : ''}${t('{league} logo saved.', { league: LEAGUE.name })}`}
              {result.skipped.length > 0 && (
                <span className="ml-1 text-amber-600">
                  {t('{n} files skipped (unrecognized team name).', { n: result.skipped.length })}{' '}
                  <span className="break-all">
                    {result.skipped.slice(0, 5).join(', ')}
                    {result.skipped.length > 5 ? '…' : ''}
                  </span>
                </span>
              )}
            </>
          )}
        </div>
      )}

      <div className="text-[11px] text-slate-500 leading-relaxed max-w-lg space-y-1">
        <p>
          {t('Upload a .zip with one image per logo, named team-name-from-to (years in which the season ends). One zip serves every era, including moved or renamed teams.')}
        </p>
        <ul className="font-mono text-[10.5px] text-slate-600 space-y-0.5">
          <li>seattle-supersonics-1996-2001.png</li>
          <li>oklahoma-city-thunder-2009-present.png</li>
          <li>kansas-city-kings-1976-1985.png</li>
          <li>chicago-bulls.png <span className="font-sans text-slate-500">{t('(no years: every season)')}</span></li>
        </ul>
        <p>{t('The images are saved on this device only and never uploaded to the server.')}</p>
      </div>

      <LeagueLogoImporter />
    </div>
  );
}
