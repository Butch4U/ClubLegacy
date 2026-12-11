import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './contexts/LanguageContext';
import {initPwaSupport} from './utils/pwa';
import './index.css';

initPwaSupport();

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);
