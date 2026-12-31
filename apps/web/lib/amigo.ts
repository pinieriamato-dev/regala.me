// Title prefix for the list each amigo invisible participant gets automatically (see joinAmigoGroup).
export const AMIGO_LIST_TITLE_PREFIX = 'Amigo invisible · '

export function isAmigoListTitle(title: string | null | undefined): boolean {
  return !!title?.startsWith(AMIGO_LIST_TITLE_PREFIX)
}

// Where the browser of someone playing without an account keeps their private link, one per draw.
export const guestCookie = (code: string) => `regalame_sorteo_${code.replace(/[^a-z0-9]/gi, '').slice(0, 40)}`
