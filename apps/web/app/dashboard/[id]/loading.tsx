export default function ListDetailLoading() {
  return (
    <div aria-busy="true" className="mx-auto" style={{ maxWidth: 720 }}>
      <p role="status" className="sr-only">Cargando la lista…</p>
      <div className="cover bone mt-14" />
      <div className="bone mt-6" style={{ width: '60%', height: 48 }} />
      <div className="bone mt-14 mb-7" style={{ height: 52 }} />
      {[1, 2, 3].map(i => (
        <div key={i} className="line"><div className="thumb" /><div className="bone grow" style={{ height: 20 }} /></div>
      ))}
    </div>
  )
}
