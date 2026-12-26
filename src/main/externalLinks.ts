import { EXTERNAL_LINK_REFUSED } from './externalLinkConstants'
import type { ExternalLinkDeps, WindowOpenDenied } from './externalLinkTypes'
import { isExternalLink } from './externalLinkUtils'

async function openExternalLink(address: string, deps: ExternalLinkDeps): Promise<void> {
  try {
    await deps.open(address)
  } catch (err) {
    deps.warn(EXTERNAL_LINK_REFUSED, err)
  }
}

/**
 * What answers a page asking for a new window: a web or mail address opens in
 * the system's default app for it, anything else opens nothing, and the app
 * never opens a window for either. A refused open is logged, never thrown.
 */
export function externalLinkHandler(
  deps: ExternalLinkDeps,
): (details: { url: string }) => WindowOpenDenied {
  return ({ url }) => {
    if (isExternalLink(url)) void openExternalLink(url, deps)
    return { action: 'deny' }
  }
}
