import {useState, type FormEvent} from 'react'
import {api} from './api'
import {Button} from './components/ui/button'
import {Input} from './components/ui/input'

export type Vendor = {id:string; email:string}

export function AccountForm({onSession,googleEnabled}:{googleEnabled:boolean;onSession:(vendor:Vendor)=>void}) {
  const [signup,setSignup] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(new URLSearchParams(location.search).has('error') ? 'Google sign-in did not finish. Try again or sign in with email.' : '')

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

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const user = await api<Vendor>('/api/auth/' + (signup ? 'sign-up' : 'sign-in'), {
        email:form.get('email'), password:form.get('password')
      })
      onSession(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="account-form" onSubmit={submit}>
    <h1>{signup ? 'Create your account' : 'Sign in to Invoq'}</h1>
    {googleEnabled && <><button type="button" onClick={googleSignIn} disabled={busy}>Continue with Google</button><div className="auth-divider">or</div></>}
    <label>Email<Input name="email" type="email" autoComplete="email" required/></label>
    <label>Password<Input key={String(signup)} name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : 1} maxLength={128} required/></label>
    {error && <p role="alert">{error}</p>}
    <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</Button>
    <button type="button" className="quiet" disabled={busy} onClick={()=>{setSignup(!signup);setError('')}}>{signup ? 'Already registered? Sign in' : 'Create an account'}</button>
  </form>
}
