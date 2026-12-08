export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="intro-card" aria-labelledby="page-title">
        <div className="eyebrow">
          <span className="status-dot" aria-hidden="true" />
          Base técnica inicial
        </div>
        <div className="intro-copy">
          <p className="overline">Plataforma digital</p>
          <h1 id="page-title">Sitio institucional en preparación</h1>
          <p className="lead">
            Estamos construyendo el espacio digital para reunir información,
            actividades y recursos en un solo lugar.
          </p>
        </div>
        <div className="notice" role="note">
          <strong>Contenido pendiente de aprobación</strong>
          <p>
            Esta versión no publica información institucional real. Los textos,
            nombres, datos de contacto, horarios, ubicaciones e imágenes se
            incorporarán únicamente después de su revisión y aprobación.
          </p>
        </div>
        <footer className="card-footer">
          <span>Entorno de desarrollo</span>
          <span>Versión inicial</span>
        </footer>
      </section>
    </main>
  );
}
