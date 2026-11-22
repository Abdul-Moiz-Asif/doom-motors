import { useEffect } from 'react'

export default function ChatwootWidget() {
  useEffect(() => {
    const baseUrl = (import.meta.env.VITE_CHATWOOT_BASE_URL || '').trim().replace(/\/+$/, '')
    const websiteToken = (import.meta.env.VITE_CHATWOOT_TOKEN || '').trim()

    if (!baseUrl || !websiteToken) return

    const initialize = () => {
      if (window.chatwootSDK && !window.__doomChatwootInitialized) {
        window.chatwootSDK.run({ websiteToken, baseUrl })
        window.__doomChatwootInitialized = true
      }
    }

    const existingScript = document.querySelector('script[data-doom-chatwoot]')
    if (existingScript) {
      if (window.chatwootSDK) initialize()
      else existingScript.addEventListener('load', initialize, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = `${baseUrl}/packs/js/sdk.js`
    script.async = true
    script.dataset.doomChatwoot = 'true'
    script.onload = initialize
    document.head.appendChild(script)
  }, [])

  return null
}

// chatwoot live build
