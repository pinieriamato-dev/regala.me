export default function PersonLoading() {
  return (
    <>
      <div className="cover bone" style={{ borderRadius: 0 }} />
      <main id="main" aria-busy="true" className="page" style={{ paddingTop: 24 }}>
        <p role="status" className="sr-only">Cargando…</p>
        <div className="mb-9 flex items-center gap-5"><div className="face is-big" /><div className="bone" style={{ width: 220, height: 52 }} /></div>
        <div className="tiles">{[1, 2, 3, 4].map(i => <div key={i} className="tile-photo" />)}</div>
      </main>
    </>
  )
}
