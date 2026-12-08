"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ApiError, apiRequest } from "@/lib/api-client";

interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  responsibleName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  internalNotes: string | null;
  isActive: boolean;
}
type DepartmentForm = {
  name: string;
  description: string;
  responsibleName: string;
  contactEmail: string;
  contactPhone: string;
  internalNotes: string;
};
const emptyForm: DepartmentForm = {
  name: "", description: "", responsibleName: "", contactEmail: "",
  contactPhone: "", internalNotes: "",
};

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Department | null>(null);
  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [modalOpen, setModalOpen] = useState(false);

  async function loadDepartments() {
    try {
      setDepartments(await apiRequest<Department[]>("admin/department-directory"));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "No se pudieron cargar los departamentos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest<Department[]>("admin/department-directory")
      .then((result) => { if (active) setDepartments(result); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof ApiError ? cause.message : "No se pudieron cargar los departamentos.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    return departments.filter((department) => {
      const values = [department.name, department.responsibleName ?? "", department.contactEmail ?? ""];
      const matchesSearch = !normalized || values.some((value) => value.toLocaleLowerCase().includes(normalized));
      const matchesStatus = status === "all" || (status === "active" ? department.isActive : !department.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [departments, search, status]);

  function openCreate() {
    setEditing(null); setForm({ ...emptyForm }); setError(""); setNotice(""); setModalOpen(true);
  }
  function openEdit(department: Department) {
    setEditing(department);
    setForm({
      name: department.name, description: department.description ?? "",
      responsibleName: department.responsibleName ?? "", contactEmail: department.contactEmail ?? "",
      contactPhone: department.contactPhone ?? "", internalNotes: department.internalNotes ?? "",
    });
    setError(""); setNotice(""); setModalOpen(true);
  }
  function closeModal() { setModalOpen(false); setEditing(null); setForm({ ...emptyForm }); }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const payload = {
      name: form.name.trim(), description: form.description.trim() || undefined,
      responsibleName: form.responsibleName.trim() || undefined,
      contactEmail: form.contactEmail.trim() || undefined,
      contactPhone: form.contactPhone.trim() || undefined,
      internalNotes: form.internalNotes.trim() || undefined,
    };
    try {
      if (editing) {
        await apiRequest<Department>(`admin/department-directory/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        setNotice("La ficha del departamento fue actualizada.");
      } else {
        await apiRequest<Department>("admin/department-directory", { method: "POST", body: JSON.stringify(payload) });
        setNotice("El departamento fue registrado.");
      }
      closeModal();
      await loadDepartments();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "No se pudo guardar el departamento.");
    } finally { setSaving(false); }
  }

  async function toggleStatus(department: Department) {
    setError(""); setNotice("");
    try {
      await apiRequest<Department>(`admin/department-directory/${department.id}`, {
        method: "PATCH", body: JSON.stringify({ isActive: !department.isActive }),
      });
      setNotice(department.isActive ? "Departamento archivado." : "Departamento reactivado.");
      await loadDepartments();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "No se pudo cambiar el estado.");
    }
  }

  return (
    <section className="departments-page">
      <div className="page-heading">
        <div><p className="overline">GESTIÓN INTERNA</p><h1>Departamentos</h1>
          <p className="page-description">Directorio privado para organizar el trabajo y la coordinación de Comunicaciones.</p></div>
        <button className="button button-primary" onClick={openCreate}>+ Nuevo departamento</button>
      </div>
      <div className="departments-summary">
        <article className="summary-card"><span className="summary-label">Registrados</span><strong>{departments.length}</strong><span className="summary-caption">En el directorio interno</span></article>
        <article className="summary-card"><span className="summary-label">Activos</span><strong>{departments.filter((item) => item.isActive).length}</strong><span className="summary-caption">Disponibles para organización</span></article>
        <article className="summary-card"><span className="summary-label">Archivados</span><strong>{departments.filter((item) => !item.isActive).length}</strong><span className="summary-caption">Se conservan como historial</span></article>
      </div>
      {notice && <div className="inline-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Cerrar aviso">×</button></div>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="data-panel">
        <div className="panel-heading departments-toolbar">
          <div><h2>Directorio</h2><p>La información es visible únicamente para usuarios autorizados de Comunicaciones.</p></div>
          <div className="departments-filters">
            <input aria-label="Buscar departamento" placeholder="Buscar por nombre o responsable" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label="Filtrar por estado" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
              <option value="all">Todos</option><option value="active">Activos</option><option value="inactive">Archivados</option>
            </select>
          </div>
        </div>
        {loading ? <p className="table-message">Cargando departamentos…</p> : filtered.length === 0 ? (
          <div className="departments-empty"><strong>{departments.length === 0 ? "Todavía no hay departamentos registrados" : "No se encontraron resultados"}</strong>
            <p>{departments.length === 0 ? "Podés comenzar cargando los departamentos con los que trabaja Comunicaciones." : "Probá cambiar la búsqueda o el filtro."}</p></div>
        ) : (
          <div className="table-wrap"><table className="users-table">
            <thead><tr><th>Departamento</th><th>Responsable</th><th>Contacto</th><th>Estado</th><th className="actions-heading">Acciones</th></tr></thead>
            <tbody>{filtered.map((department) => <tr key={department.id}>
              <td><div className="department-cell"><strong>{department.name}</strong><small>{department.description || "Sin descripción"}</small></div></td>
              <td>{department.responsibleName || "Sin asignar"}</td>
              <td>{department.contactEmail || department.contactPhone || "Sin contacto"}</td>
              <td><span className={department.isActive ? "status-pill status-active" : "status-pill status-inactive"}>{department.isActive ? "Activo" : "Archivado"}</span></td>
              <td><div className="row-actions"><button className="text-action" onClick={() => openEdit(department)}>Editar ficha</button>
                <button className="text-action danger-action" onClick={() => void toggleStatus(department)}>{department.isActive ? "Archivar" : "Reactivar"}</button></div></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
      {modalOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
        <section className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="department-modal-title">
          <div className="modal-heading"><div><p className="overline">DIRECTORIO INTERNO</p><h2 id="department-modal-title">{editing ? "Editar departamento" : "Nuevo departamento"}</h2>
            <p className="modal-subtitle">Estos datos son de uso interno de Comunicaciones.</p></div>
            <button className="modal-close" onClick={closeModal} aria-label="Cerrar">×</button></div>
          <form className="modal-form department-form" onSubmit={handleSubmit}>
            <label htmlFor="department-name">Nombre del departamento</label><input id="department-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <label htmlFor="department-description">Descripción</label><textarea id="department-description" rows={2} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <div className="department-form-grid">
              <div><label htmlFor="department-responsible">Responsable / referente</label><input id="department-responsible" maxLength={160} value={form.responsibleName} onChange={(event) => setForm({ ...form, responsibleName: event.target.value })} /></div>
              <div><label htmlFor="department-phone">Teléfono</label><input id="department-phone" maxLength={40} value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} /></div>
            </div>
            <label htmlFor="department-email">Correo de contacto</label><input id="department-email" type="email" maxLength={254} value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} />
            <label htmlFor="department-notes">Observaciones internas</label><textarea id="department-notes" rows={3} maxLength={4000} value={form.internalNotes} onChange={(event) => setForm({ ...form, internalNotes: event.target.value })} />
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions"><button type="button" className="button button-secondary" onClick={closeModal}>Cancelar</button>
              <button className="button button-primary" disabled={saving}>{saving ? "Guardando…" : "Guardar departamento"}</button></div>
          </form>
        </section>
      </div>}
    </section>
  );
}
