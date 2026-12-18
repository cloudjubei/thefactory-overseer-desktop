import { describe, expect, it } from 'vitest'
import {
  attachmentFileOf,
  type AttachmentFile,
  type RemoteBrowserRecordingStopped,
} from 'thefactory-ui/headless'
import type { ChatContext } from 'thefactory-ui/headless/api'
import {
  projectHasApp,
  canPointFromChat,
  openHereProject,
  pointingProjects,
  recordedPagesWith,
  withPagesVisited,
} from './chatPointing'

const PROJECTS = [
  { id: 'acme', title: 'Acme', hasApp: true },
  { id: 'tools', title: 'Tools', hasApp: false },
  { id: 'web', title: 'Web', hasApp: true },
]

describe('canPointFromChat', () => {
  it.each<ChatContext['type']>([
    'PROJECT',
    'PROJECT_TOPIC',
    'STORY',
    'FEATURE',
    'GROUP',
    'GROUP_TOPIC',
    'GROUP_STORY',
    'GENERAL',
  ])('lets a person point from a %s chat', (type) => {
    expect(canPointFromChat({ type })).toBe(true)
  })

  it.each<ChatContext['type']>([
    'AGENT_RUN_STORY',
    'AGENT_RUN_FEATURE',
    'AGENT_RUN_TASK',
    'GROUP_AGENT_RUN_TASK',
    'FEATURE_REQUEST',
  ])('never from a %s chat, which a run or a request writes', (type) => {
    expect(canPointFromChat({ type })).toBe(false)
  })
})

describe('pointingProjects', () => {
  it('is a project chat’s own project', () => {
    expect(pointingProjects({ type: 'STORY', projectId: 'tools' }, PROJECTS, [])).toEqual([
      { id: 'tools', title: 'Tools', hasApp: false },
    ])
  })

  it('names a project it does not know by its id', () => {
    expect(pointingProjects({ type: 'PROJECT', projectId: 'gone' }, PROJECTS, [])).toEqual([
      { id: 'gone', title: 'gone', hasApp: false },
    ])
  })

  it('is a group chat’s projects, in the group’s order, skipping ones it does not know', () => {
    expect(
      pointingProjects({ type: 'GROUP', groupId: 'g' }, PROJECTS, ['web', 'missing', 'acme']),
    ).toEqual([
      { id: 'web', title: 'Web', hasApp: true },
      { id: 'acme', title: 'Acme', hasApp: true },
    ])
  })

  it('is every project for an Overseer chat', () => {
    expect(pointingProjects({ type: 'GENERAL', timestamp: 't' }, PROJECTS, [])).toEqual(PROJECTS)
  })
})

describe('projectHasApp', () => {
  it('is a project that says it has an app', () => {
    expect(projectHasApp({ hasApp: true })).toBe(true)
  })

  it('is a project with an app folder it has not turned off', () => {
    expect(projectHasApp({ appDir: 'app' })).toBe(true)
    expect(projectHasApp({ hasApp: false, appDir: 'app' })).toBe(false)
  })

  it('is not a project that says nothing of an app', () => {
    expect(projectHasApp(undefined)).toBe(false)
    expect(projectHasApp({})).toBe(false)
  })
})

describe('openHereProject', () => {
  it('is a project chat’s own project', () => {
    expect(openHereProject({ type: 'STORY', projectId: 'tools' })).toBe('tools')
  })

  it('is none in a group or Overseer chat: the website opens among the chat’s own pages', () => {
    expect(openHereProject({ type: 'GROUP', groupId: 'g' })).toBe('')
    expect(openHereProject({ type: 'GENERAL', timestamp: 't' })).toBe('')
  })
})

const CLIP = '.factory/attachments/chat/5c1d-recording.webm'
const PAGES = [
  { timeSec: 0, url: 'https://shop.test/' },
  { timeSec: 12, url: 'https://shop.test/cart', title: 'Cart' },
]
const stoppedWith = (
  clip: string | null,
  pages: RemoteBrowserRecordingStopped['pages'],
): RemoteBrowserRecordingStopped => ({
  sessionId: 's1',
  file: CLIP,
  recording: `${CLIP}.recording`,
  ref: { clip, bundle: `${CLIP}.recording`, streams: ['pages'], ticked: [] },
  durationSec: 30,
  pages,
})

describe('recordedPagesWith', () => {
  it('keeps the pages a stopped recording visited under its clip', () => {
    const recorded = recordedPagesWith(new Map(), stoppedWith(CLIP, PAGES))
    expect(recorded.get(CLIP)).toEqual(PAGES)
  })

  it('keeps them under the kept video when the ref names no clip', () => {
    const recorded = recordedPagesWith(new Map(), stoppedWith(null, PAGES))
    expect(recorded.get(CLIP)).toEqual(PAGES)
  })

  it('keeps nothing for a recording that visited no page, leaving earlier ones as they were', () => {
    const before = new Map([['other.webm', PAGES]])
    const recorded = recordedPagesWith(before, stoppedWith(CLIP, []))
    expect([...recorded.keys()]).toEqual(['other.webm'])
    expect(before.has(CLIP)).toBe(false)
  })
})

describe('withPagesVisited', () => {
  const video = attachmentFileOf(CLIP) as AttachmentFile

  it('gives a recorded video the pages its recording visited', () => {
    expect(withPagesVisited(video, new Map([[CLIP, PAGES]]))).toEqual({
      ...video,
      pagesVisited: PAGES,
    })
  })

  it('leaves a file no recording here made as it is', () => {
    const pdf = attachmentFileOf('.factory/attachments/chat/9f-spec.pdf') as AttachmentFile
    expect(withPagesVisited(pdf, new Map([[CLIP, PAGES]]))).toBe(pdf)
  })

  it('keeps the pages a video already says it visited', () => {
    const known = { ...video, pagesVisited: [PAGES[1]!] }
    expect(withPagesVisited(known, new Map([[CLIP, PAGES]]))).toBe(known)
  })
})
