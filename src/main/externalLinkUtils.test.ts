import { describe, expect, it } from 'vitest'
import { isExternalLink } from './externalLinkUtils'

describe('isExternalLink', () => {
  it.each([
    'https://example.com/',
    'http://localhost:3000/docs?page=2#top',
    'HTTPS://EXAMPLE.COM/Path',
    'mailto:someone@example.com?subject=Hello',
  ])('opens a web or mail address: %s', (address) => {
    expect(isExternalLink(address)).toBe(true)
  })

  it.each([
    'file:///Applications/Calculator.app',
    'smb://server/share',
    'javascript:alert(1)',
    'data:text/html,<p>hi</p>',
    'blob:https://example.com/7f0c',
    'vscode://file/etc/hosts',
    'overseer://projects/p1',
    'x-apple.systempreferences:com.apple.preference.security',
    'httpsx://example.com/',
    'view-source:https://example.com/',
    'about:blank',
  ])('leaves every other scheme unopened: %s', (address) => {
    expect(isExternalLink(address)).toBe(false)
  })

  it.each(['', 'not an address', 'https://', '/projects/p1', 'example.com'])(
    'leaves what is no address unopened: "%s"',
    (address) => {
      expect(isExternalLink(address)).toBe(false)
    },
  )
})
