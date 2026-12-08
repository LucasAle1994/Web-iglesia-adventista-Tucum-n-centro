import Link from "next/link";

const modules = [
  { title: "Departamentos", description: "Organización de áreas, responsables y equipos de trabajo.", status: "En preparación", icon: "▥" },
  { title: "Solicitudes de difusión", description: "Recepción, evaluación, asignación y seguimiento de pedidos.", status: "En preparación", icon: "↗" },
  { title: "Actividades", description: "Registro de eventos y actividades de cada departamento.", status: "En preparación", icon: "▦" },
  { title: "Calendario", description: "Fechas de actividades, producción, revisión y publicación.", status: "En preparación", icon: "▣" },
  { title: "Campañas y contenidos", description: "Planificación de campañas y gestión de piezas de comunicación.", status: "En preparación", icon: "▤" },
];

export default function AdminHomePage() {
  return (
    <section className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <p className="overline">Panel de trabajo</p>
          <h1>Inicio</h1>
          <p className="page-description">Espacio de organización y seguimiento del Ministerio de Comunicaciones.</p>
        </div>
        <span className="dashboard-label">Plataforma interna</span>
      </div>

      <section className="dashboard-welcome" aria-labelledby="welcome-title">
        <div>
          <p className="dashboard-kicker">ORGANIZACIÓN Y COMUNICACIÓN</p>
          <h2 id="welcome-title">Bienvenido al panel institucional</h2>
          <p>Desde aquí se centralizará el trabajo de Comunicaciones con los departamentos de la iglesia: actividades, solicitudes y contenidos.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">IC</div>
      </section>

      <div className="dashboard-section-heading">
        <h2>Áreas de trabajo</h2>
        <p>Los módulos se habilitarán a medida que completemos cada etapa.</p>
      </div>

      <div className="module-grid">
        {modules.map((module) => (
          <article className="module-card" key={module.title}>
            <div className="module-card-top">
              <span className="module-icon" aria-hidden="true">{module.icon}</span>
              <span className="module-status">{module.status}</span>
            </div>
            <h3>{module.title}</h3>
            <p>{module.description}</p>
          </article>
        ))}
        <article className="module-card module-card-active">
          <div className="module-card-top">
            <span className="module-icon" aria-hidden="true">♙</span>
            <span className="module-status module-status-ready">Disponible</span>
          </div>
          <h3>Usuarios y permisos</h3>
          <p>Administración de cuentas, roles y responsabilidades de acceso.</p>
          <Link className="module-link" href="/admin/usuarios">Ir a usuarios <span aria-hidden="true">→</span></Link>
        </article>
      </div>

      <p className="dashboard-footnote">Esta vista no muestra indicadores operativos hasta que los módulos correspondientes estén implementados y conectados.</p>
    </section>
  );
}
