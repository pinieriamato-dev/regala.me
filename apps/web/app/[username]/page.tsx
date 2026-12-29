import { notFound } from 'next/navigation'
import { cache } from 'react'
import { createServerSupabase } from '@/lib/supabase/server'
import { occasionEmoji } from 'shared'
import type { OccasionId } from 'shared'
import Link from 'next/link'
import type { Metadata } from 'next'
import TopBar from '@/components/TopBar'
import { decodeParam } from '@/lib/params'

type Props = { params: Promise<{ username: string }> }

const getProfile = cache(async (username: string) => {
  const supabase = await createServerSupabase()
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name, bio, birthday, avatar_url, instagram')
    .eq('username', username)
    .single()
  return data
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username: rawUsername } = await params
  const username = decodeParam(rawUsername)
  const profile = await getProfile(username)
  if (!profile) notFound()
  const name = profile.display_name ?? username
  return {
    title: `Listas de ${name} — regala.me`,
    description: `Mirá las listas de regalos de ${name} en regala.me.`,
  }
}

export default async function UserProfilePage({ params }: Props) {
  const { username: rawUsername } = await params
  const username = decodeParam(rawUsername)
  const supabase = await createServerSupabase()

  const profile = await getProfile(username)
  if (!profile) notFound()

  // Only lists with something in them: every account is born with an empty "Mi lista".
  const { data: lists } = await supabase
    .from('wishlists')
    .select('id, title, slug, occasion, occasion_date, created_at, items!inner(id)')
    .eq('owner_id', profile.id)
    .eq('privacy_level', 'public')
    .order('created_at', { ascending: false })

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <TopBar band logoSize={18} />
      <main id="main" style={{ maxWidth: 600, margin: '0 auto', padding: '28px 20px' }}>
        {/* Avatar + identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 20 }}>
          <div style={{
            width: 80, height: 80, flexShrink: 0,
            border: '2px solid var(--ink)', boxShadow: 'var(--shadow-sm)',
            background: 'var(--yellow)', overflow: 'hidden',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {profile.avatar_url && /^https?:\/\//i.test(profile.avatar_url)
              ? <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <span className="rg-display" style={{ fontSize: 28 }}>
                  {(profile.display_name ?? username).slice(0, 2).toUpperCase()}
                </span>
            }
          </div>
          <div>
            <h1 className="rg-display" style={{ fontSize: 'clamp(1.8rem, 6vw, 3rem)', lineHeight: 1 }}>
              {(profile.display_name ?? username).toUpperCase()}
            </h1>
            <div className="rg-mono" style={{ fontSize: 10, marginTop: 4, color: 'var(--ink-muted)' }}>
              @{username}
            </div>
            {profile.instagram && (
              <a
                href={`https://instagram.com/${profile.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rg-mono"
                style={{ display: 'inline-block', marginTop: 8, fontSize: 10, color: 'var(--ink)', border: '2px solid var(--ink)', padding: '4px 8px', textDecoration: 'none', background: 'var(--paper)' }}
              >
                INSTAGRAM @{profile.instagram}
              </a>
            )}
          </div>
        </div>

        {/* Bio + birthday */}
        {(profile.bio || profile.birthday) && (
          <div style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {profile.bio && (
              <p style={{ fontSize: 14, color: 'rgba(15,15,15,0.7)', margin: 0, lineHeight: 1.5 }}>
                {profile.bio}
              </p>
            )}
            {profile.birthday && (
              <div className="rg-mono" style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                🎂 {new Date(profile.birthday).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}
              </div>
            )}
          </div>
        )}
        {!profile.bio && !profile.birthday && <div style={{ marginBottom: 28 }} />}

        {(lists ?? []).length === 0 ? (
          <div className="rg-empty">
            <div className="rg-display" style={{ fontSize: 28, marginBottom: 10 }}>NADA POR ACÁ <span className="rg-em">TODAVÍA.</span></div>
            <p style={{ fontSize: 14, color: 'var(--ink-muted)', margin: 0 }}>
              Cuando {profile.display_name ?? username} publique una lista, la vas a ver acá.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(lists ?? []).map((list, index) => (
              <Link
                key={list.id}
                href={`/${username}/${list.slug}`}
                className="rg-card rg-rise"
                style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16, textDecoration: 'none', color: 'var(--ink)', '--i': Math.min(index, 8) } as React.CSSProperties}
              >
                <span aria-hidden="true" style={{ fontSize: 32 }}>{occasionEmoji(list.occasion as OccasionId)}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{list.title}</div>
                  {list.occasion_date && (
                    <div className="rg-mono" style={{ fontSize: 9, marginTop: 3, color: 'var(--ink-muted)' }}>
                      {new Date(list.occasion_date).toLocaleDateString('es-AR',
                        list.occasion === 'birthday'
                          ? { day: 'numeric', month: 'long' }
                          : { day: 'numeric', month: 'long', year: 'numeric' }
                      )}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        <div style={{ marginTop: 40, padding: '20px 22px', textAlign: 'center', background: 'var(--ink)', color: 'var(--paper)' }}>
          <div className="rg-display" style={{ fontSize: 24, marginBottom: 10 }}>
            ¿QUERÉS TU PROPIA LISTA?
          </div>
          <Link href="/auth?mode=signup" className="rg-btn rg-btn-yellow" style={{ padding: '12px 22px', fontSize: 13 }}>
            CREAR LISTA →
          </Link>
        </div>
      </main>
    </div>
  )
}
