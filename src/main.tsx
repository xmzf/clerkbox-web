import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { getSavedLanguage, I18nProvider } from './i18n'
import App from './App'
import './styles/global.css'
import './styles/mockup.css'

const root = document.getElementById('root')!
const lang = getSavedLanguage()
const site = (
  <StrictMode>
    <I18nProvider initialLang={lang}>
      <App />
    </I18nProvider>
  </StrictMode>
)

// The production HTML is rendered in Chinese. Mount directly in English when
// a returning visitor has already chosen it, so hydration compares like trees.
if (lang === 'zh' && root.hasChildNodes()) hydrateRoot(root, site)
else createRoot(root).render(site)
