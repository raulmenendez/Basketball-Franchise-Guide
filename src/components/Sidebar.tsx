import { ClipboardList, Compass, Database, Trophy, X } from 'lucide-react';
import { useEffect } from 'react';
import { useLeagueLogo } from '../leagueLogo';
import { usePrefs } from '../i18n/PreferencesContext';
import { BackupActions, BackupActionsProps } from './BackupActions';
import { MyTeamSetting } from '../myTeam';
import { LanguageToggle, TextSizeToggle, ThemeToggle } from './TopBar';

interface SidebarProps extends Omit<BackupActionsProps, 'onDone'> {
  onOpenEraSetup: () => void;
  onOpenLog: () => void;
  onOpenData: () => void;
  /** Missing in the seasons without a real NBA to look at. */
  onOpenStandings?: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

/**
 * Phone/tablet menu drawer: the sections without a tab in the bottom bar, plus
 * (on phones, where the header has no settings icon) preferences and backups.
 * From 1024px up everything here lives in the header, so there is no sidebar.
 */
export function Sidebar({
  onExportJson,
  onImportJson,
  onResetLedger,
  onOpenEraSetup,
  onOpenLog,
  onOpenData,
  onOpenStandings,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const { t } = usePrefs();
  const leagueLogo = useLeagueLogo();

  useEffect(() => {
    if (!isOpenMobile) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseMobile();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpenMobile, onCloseMobile]);

  if (!isOpenMobile) return null;

  return (
    <div className="fixed inset-0 z-40 lg:hidden flex">
      <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Menu')}
        className="relative z-50 h-full overflow-y-auto flex flex-col bg-white border-r border-slate-200 w-[280px] max-w-[85vw]"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="font-display text-lg font-extrabold text-slate-900">{t('Menu')}</h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t('Close menu')}
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="px-3 pb-3" aria-label={t('Menu')}>
          {[
            ...(onOpenStandings ? [{ label: t('Real NBA'), icon: Trophy, logo: leagueLogo, onClick: onOpenStandings }] : []),
            { label: t('Transaction Log'), icon: ClipboardList, logo: null, onClick: onOpenLog },
            { label: t('Era Setup'), icon: Compass, logo: null, onClick: onOpenEraSetup },
            { label: t('Data and league'), icon: Database, logo: null, onClick: onOpenData },
          ].map(({ label, icon: Icon, logo, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="w-full flex items-center gap-3 h-11 px-2 rounded-md text-[15px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              {logo ? <img src={logo} alt="" className="lgs-item" /> : <Icon className="w-5 h-5 text-slate-500" />}
              {label}
            </button>
          ))}
        </nav>

        {/* Phones only: from 640px these live behind the settings icon in the header. */}
        <div className="sm:hidden p-5 border-t border-slate-200 space-y-4">
          <MyTeamSetting onOpen={onCloseMobile} />
          <div className="flex items-center justify-between gap-2">
            <LanguageToggle tone="light" />
            <TextSizeToggle tone="light" />
            <ThemeToggle tone="light" />
          </div>
          <BackupActions
            onExportJson={onExportJson}
            onImportJson={onImportJson}
            onResetLedger={onResetLedger}
            onDone={onCloseMobile}
          />
        </div>
      </div>
    </div>
  );
}
