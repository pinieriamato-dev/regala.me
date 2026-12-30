export default function DashboardLoading() {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">Cargando…</p>
      <div className="head"><div className="bone" style={{ width: 220, height: 52 }} /></div>
      <div className="tiles">{[1, 2, 3, 4].map(i => <div key={i} className="tile-photo" />)}</div>
    </div>
  )
}
