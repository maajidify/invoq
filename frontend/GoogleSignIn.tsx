import {useState} from 'react'
import {api} from './api'
import {Button} from './components/ui/button'

export type Vendor = {id:string; email:string}

export function GoogleSignIn({enabled,checking}:{enabled:boolean;checking:boolean}) {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(new URLSearchParams(location.search).has('error') ? 'Google sign-in did not finish. Please try again.' : '')

  async function googleSignIn() {
    setBusy(true)
    setError('')
    try {
      const deal = new URLSearchParams(location.search).get('deal')
      const result = await api<{url:string}>('/api/auth/google', {deal})
      location.assign(result.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not start.')
      setBusy(false)
    }
  }

  return <section className="account-form" aria-labelledby="sign-in-title">
    <h1 id="sign-in-title">Sign in to Invoq</h1>
    <Button type="button" onClick={googleSignIn} disabled={checking || !enabled || busy}>
      {busy ? 'Opening Google…' : 'Continue with Google'}
    </Button>
    {!checking && !enabled && <p role="status">Google sign-in is awaiting configuration.</p>}
    {error && <p role="alert">{error}</p>}
  </section>
}
