import { describe, expect, it, vi } from 'vitest'
import { externalLinkHandler } from './externalLinks'
import { EXTERNAL_LINK_REFUSED } from './externalLinkConstants'

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

describe('externalLinkHandler', () => {
  it('opens a web address in the default browser and no window in the app', async () => {
    const open = vi.fn(async () => undefined)
    const warn = vi.fn()
    expect(externalLinkHandler({ open, warn })({ url: 'https://example.com/a?b=1' })).toEqual({
      action: 'deny',
    })
    await settled()
    expect(open.mock.calls).toEqual([['https://example.com/a?b=1']])
    expect(warn).not.toHaveBeenCalled()
  })

  it('opens nothing for any other address, and no window in the app either', async () => {
    const open = vi.fn(async () => undefined)
    expect(externalLinkHandler({ open, warn: vi.fn() })({ url: 'file:///etc/hosts' })).toEqual({
      action: 'deny',
    })
    await settled()
    expect(open).not.toHaveBeenCalled()
  })

  it.each<[string, () => Promise<void>]>([
    ['is refused', () => Promise.reject(new Error('No application is set to open it'))],
    [
      'throws at once',
      () => {
        throw new Error('No application is set to open it')
      },
    ],
  ])('says so when the open %s, and still opens no window', async (_, open) => {
    const warn = vi.fn()
    expect(externalLinkHandler({ open, warn })({ url: 'mailto:someone@example.com' })).toEqual({
      action: 'deny',
    })
    await settled()
    expect(warn.mock.calls).toEqual([
      [EXTERNAL_LINK_REFUSED, new Error('No application is set to open it')],
    ])
  })
})
