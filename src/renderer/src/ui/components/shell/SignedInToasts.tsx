import { useAuth } from '@core/contexts/AuthContext'
import { useSignedInToasts } from 'thefactory-ui/web'

/** Takes the messages about the person's own work away once they sign out: the toasts sit above the sign-in. */
export default function SignedInToasts(): null {
  useSignedInToasts(!!useAuth().token)
  return null
}
