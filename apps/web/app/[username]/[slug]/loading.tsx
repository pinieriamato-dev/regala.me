export default function GifterLoading() {
  return (
    <>
      <div className="cover bone" style={{ borderRadius: 0 }} />
      <main id="main" aria-busy="true" className="page" style={{ paddingTop: 24 }}>
        <p role="status" className="sr-only">Cargando la lista…</p>
        <div className="bone mb-9" style={{ width: 'min(420px, 80%)', height: 52 }} />
        <div className="tiles">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="tile-photo" />)}
        </div>
      </main>
    </>
  )
}
