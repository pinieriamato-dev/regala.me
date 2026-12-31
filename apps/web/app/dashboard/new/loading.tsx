export default function FormLoading() {
  return (
    <div aria-busy="true" className="mx-auto stack" style={{ maxWidth: 460 }}>
      <p role="status" className="sr-only">Cargando…</p>
      <div className="bone" style={{ width: '60%', height: 52 }} />
      {[1, 2, 3, 4].map(i => <div key={i} className="bone" style={{ height: 52 }} />)}
    </div>
  )
}
