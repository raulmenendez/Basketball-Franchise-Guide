import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { LEAGUE, clearLeagueLogo, importLeagueLogo, useLeagueLogo } from '../leagueLogo';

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
    <div className="cf-act">
      <div className="cf-league">
        {logo && <img src={logo} alt={LEAGUE.name} />}
        <div>
          <h3>{t('{league} logo', { league: LEAGUE.name })}</h3>
          <p>{t('It shows on the real league and on yours. Upload a picture, or a ZIP with one named {file}.', { file })}</p>
        </div>
      </div>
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
      <div className={logo ? 'cf-two' : 'grid'}>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="cf-btn">
          {busy ? <Loader2 size={19} className="animate-spin" /> : <ImagePlus size={19} />}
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
            className="cf-btn"
          >
            <Trash2 size={19} />
            {t('Remove')}
          </button>
        )}
      </div>
      {message && (
        <p role="status" className={message.bad ? 'bad' : 'good'}>
          {message.text}
        </p>
      )}
    </div>
  );
}
