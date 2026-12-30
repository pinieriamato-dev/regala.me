import TopBar from '@/components/TopBar'

export default function ProfileLoading() {
  return (
    <>
      <TopBar />
      <main id="main" aria-busy="true" className="page">
        <p role="status" className="sr-only">Cargando el perfil…</p>
        <div className="mb-9 flex items-center gap-5"><div className="face is-big" /><div className="bone" style={{ width: 220, height: 52 }} /></div>
        <div className="tiles">{[1, 2, 3, 4].map(i => <div key={i} className="tile-photo" />)}</div>
      </main>
    </>
  )
}
