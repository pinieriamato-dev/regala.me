// Supabase answers in English. Codes: https://supabase.com/docs/guides/auth/debugging/error-codes
const MESSAGES: Record<string, string> = {
  invalid_credentials: 'El mail o la contraseña no coinciden.',
  email_not_confirmed: 'Todavía no confirmaste tu mail. Buscá el link que te mandamos.',
  user_already_exists: 'Ese mail ya tiene cuenta. Probá entrar.',
  email_exists: 'Ese mail ya tiene cuenta. Probá entrar.',
  email_address_invalid: 'Ese mail no parece válido. Fijate si está bien escrito.',
  weak_password: 'Esa contraseña es muy fácil de adivinar. Probá con otra.',
  same_password: 'Esa es la contraseña que ya tenías. Elegí otra.',
  over_email_send_rate_limit: 'Ya te mandamos varios mails. Esperá unos minutos y probá de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  captcha_failed: 'No pudimos comprobar el captcha. Probá de nuevo.',
  session_not_found: 'El link venció. Pedí uno nuevo.',
  session_expired: 'El link venció. Pedí uno nuevo.',
}

export function authErrorMessage(error: { code?: string; message: string }): string {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]
  // supabase-js raises this one itself, with no code.
  if (/session missing/i.test(error.message)) return MESSAGES.session_expired
  console.error('[auth]', error.code ?? 'no code', error.message)
  return 'No pudimos hacerlo. Probá de nuevo en un rato.'
}
