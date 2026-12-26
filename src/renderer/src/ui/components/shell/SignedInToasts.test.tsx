import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { causeMissedToast } from 'thefactory-ui/headless'
import { ToastProvider, useToast } from 'thefactory-ui/web'

const auth = vi.hoisted(() => ({ token: 'signed-in' as string | null }))
vi.mock('@core/contexts/AuthContext', () => ({ useAuth: () => auth }))

import SignedInToasts from './SignedInToasts'

const MISSED = {
  runId: 'r1',
  title: 'Print a recipe',
  scope: { kind: 'project' as const, projectId: 'recipes' },
  why: 'failed' as const,
}

afterEach(cleanup)

it('takes a missed run’s message away at sign-out, and shows none that comes after', () => {
  let miss = (): void => undefined
  function App(): React.JSX.Element {
    const { toast } = useToast()
    miss = () => toast(causeMissedToast(MISSED, () => undefined))
    return <SignedInToasts />
  }
  const app = (
    <ToastProvider>
      <App />
    </ToastProvider>
  )
  const { rerender } = render(app)
  act(() => miss())
  expect(screen.getByText(/Print a recipe/)).toBeTruthy()
  auth.token = null
  rerender(
    <ToastProvider>
      <App />
    </ToastProvider>,
  )
  expect(screen.queryByText(/Print a recipe/)).toBeNull()
  act(() => miss())
  expect(screen.queryByText(/Print a recipe/)).toBeNull()
})
