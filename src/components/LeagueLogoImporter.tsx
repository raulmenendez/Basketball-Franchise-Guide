import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { LEAGUE, clearLeagueLogo, importLeagueLogo, useLeagueLogo } from '../leagueLogo';

const button =
  'inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50';

/** Optional: the logo of the league, from a picture or a zip on this device. It goes on the real league and on yours. */
export function LeagueLogoImporter() {
  const { t } = usePrefs();
  const logo = useLeagueLogo();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const file = `${LEAGUE.name.toLowerCase()}.png`;

  const onFile = async (picked?: File) => {
    if (!picked) return;
    setBusy(true);
    setMessage(null);
    try {
      setMessage(
        (await importLeagueLogo(picked))
          ? { text: `✓ ${t('{league} logo saved.', { league: LEAGUE.name })}` }
          : { text: t('The ZIP has no picture named {file}.', { file }), bad: true },
      );
    } catch {
      setMessage({ text: t('That picture could not be read or saved.'), bad: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-slate-200 flex items-center gap-4">
      {logo && <img src={logo} alt={LEAGUE.name} className="shrink-0 w-16 h-[72px] object-contain" />}
      <div className="min-w-0 space-y-2">
        <h3 className="text-sm font-bold text-slate-900">{t('{league} logo', { league: LEAGUE.name })}</h3>
        <p className="text-xs text-slate-600">
          {t('It shows on the real league and on yours. Upload a picture, or a ZIP with one named {file}.', { file })}
        </p>
        <input
          ref={input}
          type="file"
          accept="image/*,.zip,application/zip,application/x-zip-compressed"
          className="hidden"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={button}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
            {logo ? t('Change the logo') : t('Upload the logo')}
          </button>
          {logo && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMessage(null);
                void clearLeagueLogo();
              }}
              className={button}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('Remove')}
            </button>
          )}
        </div>
        {message && (
          <p role="status" className={`text-xs ${message.bad ? 'text-red-700' : 'text-emerald-700'}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
