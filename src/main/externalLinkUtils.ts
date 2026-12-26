import { EXTERNAL_LINK_PROTOCOLS } from './externalLinkConstants'

/** Whether an address is one the app opens in the default browser or mail app. Pure. */
export function isExternalLink(address: string): boolean {
  try {
    return EXTERNAL_LINK_PROTOCOLS.includes(new URL(address).protocol)
  } catch {
    return false
  }
}
