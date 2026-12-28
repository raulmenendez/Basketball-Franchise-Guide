import {createRoot} from 'react-dom/client';
import { initPwaUpdates } from './pwaUpdate';
import { initCloudSync } from './cloud/sync';
import { EraRoot } from './EraRoot';
import './index.css';
import './ui.css';
import { PreferencesProvider } from './i18n/PreferencesContext';

initPwaUpdates();
// Before rendering: the app's first saves must already be noticed by the sync.
initCloudSync();

createRoot(document.getElementById('root')!).render(
  <PreferencesProvider>
    <EraRoot />
  </PreferencesProvider>
);
