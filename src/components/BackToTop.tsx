import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';

/** Floating "back to top" button for long lists; appears after scrolling about two screens. */
export function BackToTop() {
  const { t } = usePrefs();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 2);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={t('Back to top')}
      title={t('Back to top')}
      className="fixed right-4 bottom-[calc(5.5rem+var(--dock,0px)+env(safe-area-inset-bottom))] lg:bottom-6 z-40 inline-flex items-center justify-center w-12 h-12 rounded-full bg-brand-navy text-brand-cream shadow-lg ring-1 ring-brand-cream/20 hover:brightness-110 cursor-pointer"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}
