'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { handleAuth, requestPasswordReset } from './actions'
import HCaptcha from '@hcaptcha/react-hcaptcha'
import PageView from '@/components/PageView'
import Entry from '@/components/Entry'
import { Field } from '@/components/Field'
import { useFormAction } from '@/lib/use-form-action'

type Mode = 'signin' | 'signup' | 'forgot'

interface AuthFormProps {
  siteKey: string
}

export default function AuthForm({ siteKey }: AuthFormProps) {
  const params = useSearchParams()
  const [mode, setMode] = useState<Mode>(
    params.get('mode') === 'signup' ? 'signup' : 'signin'
  )
  const urlError = ({
    confirmation_failed: 'El link expiró o no es válido. Probá entrar; si no podés, pedí uno nuevo.',
    other_device: 'Tu mail ya está confirmado. Entrá con tu contraseña.',
    recovery_other_device: 'Abrí el link de recuperación en el mismo navegador donde lo pediste, o pedí uno nuevo.',
  } as Record<string, string>)[params.get('error') ?? ''] ?? null
  const { state: authState, form: authForm, pending: authPending } = useFormAction(handleAuth)
  const { state: forgotState, form: forgotForm, pending: forgotPending } = useFormAction(requestPasswordReset)
  const [googlePending, setGooglePending] = useState(false)

  const authCaptchaRef = useRef<HCaptcha>(null)
  const forgotCaptchaRef = useRef<HCaptcha>(null)
  const [authCaptchaToken, setAuthCaptchaToken] = useState('')
  const [forgotCaptchaToken, setForgotCaptchaToken] = useState('')

  const handleGoogleAuth = () => {
    setGooglePending(true)
    const next = params.get('next')
    window.location.href = next ? `/auth/google?next=${encodeURIComponent(next)}` : '/auth/google'
  }

  useEffect(() => {
    setMode(params.get('mode') === 'signup' ? 'signup' : 'signin')
  }, [params])

  useEffect(() => {
    if (authState?.error) {
      setAuthCaptchaToken('')
      authCaptchaRef.current?.resetCaptcha()
    }
  }, [authState])

  useEffect(() => {
    if (forgotState?.error) {
      setForgotCaptchaToken('')
      forgotCaptchaRef.current?.resetCaptcha()
    }
  }, [forgotState])

  const switchMode = (newMode: Mode) => {
    setMode(newMode)
    setAuthCaptchaToken('')
    setForgotCaptchaToken('')
    authCaptchaRef.current?.resetCaptcha()
    forgotCaptchaRef.current?.resetCaptcha()
  }

  const sent = mode === 'forgot' ? forgotState?.success : authState?.success
  const back = <button type="button" onClick={() => switchMode('signin')} className="text-btn">Volver a entrar</button>

  if (sent) {
    return (
      <Entry>
        <h1 className="t-title">Fijate en tu mail</h1>
        <p role="status" className="t-lead mt-4 mb-6">{sent}</p>
        {back}
      </Entry>
    )
  }

  if (mode === 'forgot') {
    return (
      <Entry>
        <h1 className="t-title">Contraseña nueva</h1>
        <p className="t-lead mt-3 mb-7">Te mandamos un link a tu mail para que la cambies.</p>
        <form {...forgotForm} className="stack">
          <input type="hidden" name="captchaToken" value={forgotCaptchaToken} />
          <EmailField />
          {siteKey && <HCaptcha ref={forgotCaptchaRef} sitekey={siteKey} onVerify={setForgotCaptchaToken} onExpire={() => setForgotCaptchaToken('')} />}
          {forgotState?.error && <ErrorText>{forgotState.error}</ErrorText>}
          <button className="btn is-wide" type="submit" disabled={forgotPending || (!!siteKey && !forgotCaptchaToken)}>
            {forgotPending ? 'Mandando…' : 'Mandarme el link'}
          </button>
        </form>
        <p className="mt-3 text-center">{back}</p>
      </Entry>
    )
  }

  const signup = mode === 'signup'
  return (
    <Entry>
      {signup && <PageView page="alta" />}
      <h1 className="t-title mb-7">{signup ? 'Hacé tu lista' : 'Entrá a tus listas'}</h1>

      <button type="button" className="btn is-quiet is-wide" onClick={handleGoogleAuth} disabled={googlePending}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {googlePending ? 'Abriendo Google…' : 'Seguir con Google'}
      </button>
      <p className="my-5 text-center muted">o con tu mail</p>

      <form {...authForm} className="stack">
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="next" value={params.get('next') ?? ''} />
        <input type="hidden" name="captchaToken" value={authCaptchaToken} />
        {signup && (
          <Field label="Tu nombre" hint="Es el que ve quien te regala.">
            <input className="input" name="name" autoComplete="name" autoCapitalize="words" required />
          </Field>
        )}
        <EmailField />
        <Field label="Contraseña" hint={signup ? 'Al menos 6 caracteres, con letras y números.' : undefined}>
          <input className="input" type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={6} required />
        </Field>
        {siteKey && <HCaptcha ref={authCaptchaRef} sitekey={siteKey} onVerify={setAuthCaptchaToken} onExpire={() => setAuthCaptchaToken('')} />}
        {(authState?.error || urlError) && <ErrorText>{authState?.error ?? urlError}</ErrorText>}
        <button className="btn is-wide" type="submit" disabled={authPending || (!!siteKey && !authCaptchaToken)}>
          {authPending ? 'Un segundo…' : signup ? 'Crear mi cuenta' : 'Entrar'}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap justify-center gap-x-6">
        <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="text-btn">{signup ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button>
        {!signup && <button type="button" onClick={() => switchMode('forgot')} className="text-btn">Olvidé mi contraseña</button>}
      </div>
    </Entry>
  )
}

function EmailField() {
  return (
    <Field label="Mail">
      <input className="input" type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required />
    </Field>
  )
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="error" style={{ margin: 0 }}>{children}</p>
}
