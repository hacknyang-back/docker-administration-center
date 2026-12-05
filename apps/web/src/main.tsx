import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App';
import { applyTheme } from './lib/state';
import { getLang } from './lib/i18n';

applyTheme();
document.documentElement.lang = getLang();
createRoot(document.getElementById('root')!).render(<App />);
