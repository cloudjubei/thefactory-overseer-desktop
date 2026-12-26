import { useState } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SUPERVISOR_CAUSE_UNDO_MS,
  supervisorCauseAsks,
  type ScopeCauseAsk,
  type SupervisorAskView,
  type SupervisorPanelView,
} from 'thefactory-ui/headless'
import { ToastProvider } from 'thefactory-ui/web'

const mocks = vi.hoisted(() => ({
  resume: vi.fn<(request: { path: { runId: string } }) => Promise<unknown>>(),
  view: undefined as unknown,
  navigate: vi.fn(),
}))
vi.mock('react-router-dom', async (actual) => ({
  ...(await actual<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}))
vi.mock('thefactory-ui/headless/api', async (actual) => ({
  ...(await actual<typeof import('thefactory-ui/headless/api')>()),
  resumeProcessRun: mocks.resume,
  useApi: () => API,
}))
vi.mock('thefactory-ui/headless', async (actual) => ({
  ...(await actual<typeof import('thefactory-ui/headless')>()),
  useApi: () => API,
  useOnWsReopen: () => undefined,
  useProjectsGroups: () => ({ groups: [] }),
  useScopeManagerDefaults: () => undefined,
  useScopeMemory: () => undefined,
  useSupervisor: () => ({
    view: mocks.view,
    loading: false,
    setEnabled: () => undefined,
    toggle: () => undefined,
    refresh: () => undefined,
    undo: () => undefined,
  }),
  useWorkQueue: () => ({ view: undefined, candidates: [], refresh: () => undefined }),
}))
vi.mock('@ui/components/agents/RunModelChipConnected', () => ({
  renderLaunchModelChip: () => null,
}))
vi.mock('@ui/hooks/useNavigateToResource', () => ({ useNavigateToResource: () => () => undefined }))

import { useScopeSupervisor } from '@ui/hooks/useScopeSupervisor'
import SupervisorDock from './SupervisorDock'

const API = { ws: { on: () => () => undefined }, client: 'desktop' }
const SCOPE = { kind: 'project' as const, projectId: 'recipes' }
const RUNS = ['Print', 'Units', 'Timer']
const STOPS = RUNS.map((title) => ({
  runId: title,
  rootRunId: title,
  parkedAt: 1,
  reason: 'step-errored',
  stepName: 'Checks',
  detail: 'The disk was full.',
  scope: SCOPE,
  title,
  asks: [],
  manager: { handling: false, escalated: false },
  causeKey: 'disk',
})) as unknown as Parameters<typeof supervisorCauseAsks>[1]
const CAUSE = {
  key: 'disk',
  kind: 'disk',
  detail: 'Disk full',
  leadRunId: 'Print',
  runIds: RUNS,
  spentUsd: 0,
  answers: [{ choice: 'retry', label: 'Try again' }],
} as unknown as ScopeCauseAsk
const ASK = {
  key: 'Bake:1',
  runId: 'Bake',
  parkedAt: 1,
  rootRunId: 'Bake',
  scope: SCOPE,
  scopeLabel: 'recipes',
  title: 'Bake',
  where: 'Checks',
  question: 'Bake again?',
  answers: [{ choice: 'retry', label: 'Bake again', recommended: true, pickBy: 'host' }],
  toolAsks: 0,
} as unknown as SupervisorAskView

const movedOn = {
  isAxiosError: true,
  response: { status: 409, data: { error: 'At another stop.', code: 'stop-moved-on' } },
}
const MOVED_ON = '“Timer” had moved on, so it did not take the answer.'
const NOT_SENT = 'The answer did not go through for “Timer”. It may still be waiting.'
const unhandled = vi.fn()

function Page(): React.JSX.Element {
  const [scope] = useState(SCOPE)
  const scopeSupervisor = useScopeSupervisor(scope)
  return (
    <>
      <button onClick={scopeSupervisor.toggleDrawer}>open or shut</button>
      <SupervisorDock scopeSupervisor={scopeSupervisor} scopeName="Recipes" />
    </>
  )
}

const times = (text: string): number => document.body.textContent!.split(text).length - 1
const press = (name: RegExp): boolean => fireEvent.click(screen.getByRole('button', { name }))
const pass = (ms: number): Promise<unknown> => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  vi.useFakeTimers()
  process.on('unhandledRejection', unhandled)
  mocks.view = {
    enabled: true,
    switchLabel: '',
    switchDetail: '',
    actions: [],
    asks: [ASK],
    causeAsks: supervisorCauseAsks([CAUSE], STOPS, []),
    fullAuto: [],
  } satisfies SupervisorPanelView
  mocks.resume.mockImplementation(async ({ path }) => {
    if (path.runId === 'Timer') throw movedOn
  })
  render(
    <MemoryRouter>
      <ToastProvider>
        <Page />
      </ToastProvider>
    </MemoryRouter>,
  )
  press(/^open or shut$/)
})
afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  await new Promise((done) => setTimeout(done, 0))
  process.off('unhandledRejection', unhandled)
  expect(unhandled).not.toHaveBeenCalled()
  vi.clearAllMocks()
})

describe('an answer given to several runs from the supervisor', () => {
  it('says once, on its card, which run had moved on', async () => {
    press(/^Try again — all 3/)
    await pass(SUPERVISOR_CAUSE_UNDO_MS)
    expect(mocks.resume).toHaveBeenCalledTimes(3)
    expect(times('Answered for 2 of 3 runs: Try again.')).toBe(1)
    expect(times(MOVED_ON)).toBe(1)
    expect(times('At another stop.')).toBe(0)
  })

  it('says it in a message that stays when the drawer was shut first, and opens the run', async () => {
    press(/^Try again — all 3/)
    press(/^open or shut$/)
    await pass(60_000)
    expect(times(MOVED_ON)).toBe(1)
    expect(times('At another stop.')).toBe(0)
    press(/^Open run$/)
    expect(mocks.navigate).toHaveBeenCalledWith(expect.stringContaining('Timer'))
  })

  it('never says a run had moved on when its answer did not go through', async () => {
    mocks.resume.mockImplementation(async ({ path }) => {
      if (path.runId === 'Timer') throw new Error('offline')
    })
    press(/^Try again — all 3/)
    await pass(SUPERVISOR_CAUSE_UNDO_MS)
    expect(times(NOT_SENT)).toBe(1)
    expect(times('had moved on')).toBe(0)
    expect(times('offline')).toBe(0)
  })
})

describe('an answer given to one run from the supervisor', () => {
  it('leaves the list at once, and is back with why when it is refused', async () => {
    let refuse: (err: unknown) => void = () => undefined
    mocks.resume.mockImplementation(() => new Promise((_, reject) => (refuse = reject)))
    press(/^Bake again/)
    expect(times('Bake again?')).toBe(0)
    await act(async () => refuse(movedOn))
    expect(times('Bake again?')).toBe(1)
    expect(times('At another stop.')).toBe(1)
  })
})
