import { ImagePlus, RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { fileToCrestDataUrl, useTeamLook } from '../teamLook';

/** Lets the user attach their own crest image to a team (stored only on this device). */
export function CrestEditor({ teamId }: { teamId: string }) {
  const { t } = usePrefs();
  const { hasCustomLogo, setLogo, clearLogo } = useTeamLook();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const custom = hasCustomLogo(teamId);

  const onFile = async (file?: File) => {
    setError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(t('Choose an image file (PNG, JPG, SVG or WebP).'));
      return;
    }
    try {
      const dataUrl = await fileToCrestDataUrl(file);
      if (!setLogo(teamId, dataUrl)) setError(t('Not enough space on this device to save the image.'));
    } catch {
      setError(t('That image could not be read.'));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1 min-h-10 text-[15px] font-medium text-red-700 hover:underline cursor-pointer"
      >
        <ImagePlus className="w-4 h-4" />
        {custom ? t('Change crest image') : t('Use my own crest image')}
      </button>
      {custom && (
        <button
          type="button"
          onClick={() => clearLogo(teamId)}
          className="inline-flex items-center gap-1 min-h-10 text-[15px] font-medium text-slate-600 hover:underline cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          {t('Back to team colors')}
        </button>
      )}
      {error && <span className="w-full text-[15px] text-red-700">{error}</span>}
    </div>
  );
}
