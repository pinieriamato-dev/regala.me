export default function FriendsLoading() {
  return (
    <div aria-busy="true" className="mx-auto" style={{ maxWidth: 720 }}>
      <p role="status" className="sr-only">Cargando a tus amigos…</p>
      <div className="bone mb-7" style={{ width: 200, height: 52 }} />
      {[1, 2, 3].map(i => <div key={i} className="line"><div className="face" /><div className="bone grow" style={{ height: 20 }} /></div>)}
    </div>
  )
}
