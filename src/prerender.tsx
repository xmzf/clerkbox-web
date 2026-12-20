import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'
import { I18nProvider } from './i18n'
import { siteCopy } from './content/site'
import { PRODUCT_VERSION, REPO_URL } from './lib/releases'

export function renderHomepage() {
  return renderToString(
    <StrictMode>
      <I18nProvider><App /></I18nProvider>
    </StrictMode>,
  )
}

const home = 'https://clerkbox.xmzf.space/'
export const structuredData = [
  {
    '@type': 'WebSite',
    '@id': `${home}#website`,
    url: home,
    name: 'ClerkBox',
    inLanguage: 'zh-CN',
  },
  {
    '@type': 'WebPage',
    '@id': `${home}#webpage`,
    url: home,
    name: siteCopy.zh.meta.title,
    description: siteCopy.zh.meta.description,
    inLanguage: 'zh-CN',
    isPartOf: { '@id': `${home}#website` },
    mainEntity: { '@id': `${home}#software` },
  },
  {
    '@type': 'SoftwareApplication',
    '@id': `${home}#software`,
    name: 'ClerkBox',
    url: home,
    description: siteCopy.zh.meta.description,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Windows, macOS, Linux',
    softwareVersion: PRODUCT_VERSION,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, url: `${home}#download` },
    license: `${REPO_URL}/blob/main/LICENSE`,
    sameAs: REPO_URL,
    publisher: { '@id': 'https://xmzf.space/#organization', name: 'XMZF vAI', '@type': 'Organization' },
  },
].map((entity) => ({ '@context': 'https://schema.org', ...entity }))
