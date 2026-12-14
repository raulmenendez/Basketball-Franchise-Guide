import { Download, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePrefs } from '../i18n/PreferencesContext';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export function PWAInstallButton({ variant = 'full' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { t } = usePrefs();

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-red-700 shrink-0" />
          <span>{isIOS ? t('Add App') : t('Install App')}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full inline-flex items-center justify-center gap-2 min-h-10 px-3 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isIOS ? t('Install on iPhone / iPad') : t('Install Mobile App')}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-lg w-full sm:max-w-sm p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="ios-install-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  {t('Install on iPhone / iPad')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('Use Hoops Era full-screen & offline while you play.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={t('Close instructions')}
                className="w-10 h-10 -mr-2 -mt-2 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-slate-700 border-t border-slate-100 pt-3">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-red-700 mt-0.5">
                  01
                </span>
                <span>
                  {t('Tap the')}{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    {t('Share')} <Share className="w-3.5 h-3.5 inline" />
                  </span>{' '}
                  {t('button in Safari’s toolbar.')}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-red-700 mt-0.5">
                  02
                </span>
                <span>
                  {t('Scroll down and tap')}{' '}
                  <span className="font-semibold text-slate-900">
                    {t('Add to Home Screen')}
                  </span>
                  .
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-11 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
            >
              {t('Got It')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
