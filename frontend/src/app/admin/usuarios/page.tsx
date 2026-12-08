"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";

type ManagedUser = {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
type Role = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  scopeType: "global" | "department" | "global_or_department";
  isSystem: boolean;
  permissions: string[];
};
type Department = { id: string; code: string; name: string; description: string | null };
type RoleAssignment = {
  id: string;
  role: { code: string; name: string; scopeType: string };
  department: { id: string; code: string; name: string } | null;
  grantedBy: { id: string; displayName: string } | null;
  grantedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
};
type UserListResponse = {
  data: ManagedUser[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

function readableError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado.";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" }).format(new Date(value));
}

export default function UsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [pagination, setPagination] = useState<UserListResponse["pagination"]>({
    page: 1, pageSize: 20, total: 0, totalPages: 0,
  });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [assignments, setAssignments] = useState<RoleAssignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [showGrantRole, setShowGrantRole] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [roleCode, setRoleCode] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const loadUsers = useCallback(async (page: number, term: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pagination.pageSize),
      });
      if (term.trim()) params.set("search", term.trim());
      const result = await apiRequest<UserListResponse>("admin/users?" + params.toString());
      setUsers(result.data);
      setPagination(result.pagination);
    } catch (cause) {
      setError(readableError(cause));
    } finally {
      setLoading(false);
    }
  }, [pagination.pageSize]);

  useEffect(() => {
    let active = true;
    apiRequest<UserListResponse>("admin/users?page=1&pageSize=20")
      .then((result) => {
        if (!active) return;
        setUsers(result.data);
        setPagination(result.pagination);
      })
      .catch((cause: unknown) => {
        if (active) setError(readableError(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    apiRequest<Role[]>("admin/roles")
      .then((result) => { if (active) setRoles(result); })
      .catch(() => { if (active) setRoles([]); });
    apiRequest<Department[]>("admin/departments")
      .then((result) => { if (active) setDepartments(result); })
      .catch(() => { if (active) setDepartments([]); });
    return () => { active = false; };
  }, []);

  async function searchUsers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
    await loadUsers(1, searchInput.trim());
  }

  async function changePage(page: number) {
    await loadUsers(page, search);
  }

  function openCreate() {
    setDisplayName("");
    setEmail("");
    setInitialPassword("");
    setFormError("");
    setShowCreate(true);
  }

  function openEdit(user: ManagedUser) {
    setEditingUser(user);
    setDisplayName(user.displayName);
    setEmail(user.email);
    setFormError("");
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      await apiRequest<ManagedUser>("admin/users", {
        method: "POST",
        body: JSON.stringify({ displayName, email, initialPassword }),
      });
      setShowCreate(false);
      setNotice("La cuenta se creó correctamente. Ahora podés asignarle uno o más roles.");
      await loadUsers(1, search);
    } catch (cause) {
      setFormError(readableError(cause));
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    setFormError("");
    try {
      await apiRequest<ManagedUser>(`admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({ displayName, email }),
      });
      setEditingUser(null);
      setNotice("Los datos del usuario se actualizaron.");
      await loadUsers(pagination.page, search);
    } catch (cause) {
      setFormError(readableError(cause));
    } finally {
      setSaving(false);
    }
  }

  async function toggleUser(user: ManagedUser) {
    const action = user.isActive ? "deactivate" : "activate";
    const message = user.isActive
      ? `¿Desactivar la cuenta de ${user.displayName}? Sus sesiones activas se revocarán.`
      : `¿Reactivar la cuenta de ${user.displayName}?`;
    if (!window.confirm(message)) return;
    setError("");
    try {
      await apiRequest<ManagedUser>(`admin/users/${user.id}/${action}`, { method: "POST" });
      setNotice(user.isActive ? "La cuenta fue desactivada." : "La cuenta fue reactivada.");
      await loadUsers(pagination.page, search);
    } catch (cause) {
      setError(readableError(cause));
    }
  }

  async function openUserRoles(user: ManagedUser) {
    setSelectedUser(user);
    setShowGrantRole(false);
    setLoadingAssignments(true);
    setFormError("");
    try {
      const result = await apiRequest<RoleAssignment[]>(`admin/users/${user.id}/roles`);
      setAssignments(result);
    } catch (cause) {
      setAssignments([]);
      setFormError(readableError(cause));
    } finally {
      setLoadingAssignments(false);
    }
  }

  const selectedRole = useMemo(
    () => roles.find((role) => role.code === roleCode) ?? null,
    [roles, roleCode],
  );

  function startGrantRole() {
    setRoleCode(roles[0]?.code ?? "");
    setDepartmentId("");
    setFormError("");
    setShowGrantRole(true);
  }

  async function submitGrantRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUser || !selectedRole) return;
    setSaving(true);
    setFormError("");
    try {
      await apiRequest<RoleAssignment>(`admin/users/${selectedUser.id}/roles`, {
        method: "POST",
        body: JSON.stringify({
          roleCode,
          ...(departmentId ? { departmentId } : {}),
        }),
      });
      const result = await apiRequest<RoleAssignment[]>(`admin/users/${selectedUser.id}/roles`);
      setAssignments(result);
      setShowGrantRole(false);
      setNotice("El rol fue asignado correctamente.");
    } catch (cause) {
      setFormError(readableError(cause));
    } finally {
      setSaving(false);
    }
  }

  async function revokeAssignment(assignment: RoleAssignment) {
    if (!selectedUser) return;
    if (!window.confirm(`¿Revocar el rol ${assignment.role.name}?`)) return;
    setFormError("");
    try {
      await apiRequest<RoleAssignment>(
        `admin/users/${selectedUser.id}/roles/${assignment.id}`,
        { method: "DELETE" },
      );
      setAssignments((current) => current.map((item) =>
        item.id === assignment.id ? { ...item, revokedAt: new Date().toISOString() } : item,
      ));
      setNotice("La asignación fue revocada. El historial se conserva.");
    } catch (cause) {
      setFormError(readableError(cause));
    }
  }

  return (
    <section className="users-page">
      <div className="page-heading">
        <div>
          <p className="overline">Administración del sistema</p>
          <h1>Usuarios</h1>
          <p className="page-description">Gestioná las cuentas y sus responsabilidades dentro de la plataforma.</p>
        </div>
        <button className="button button-primary" onClick={openCreate}>＋ Nuevo usuario</button>
      </div>

      <div className="users-summary">
        <div className="summary-card">
          <span className="summary-label">Cuentas encontradas</span>
          <strong>{pagination.total}</strong>
          <span className="summary-caption">Según el filtro actual</span>
        </div>
        <div className="summary-card">
          <span className="summary-label">Activas en esta página</span>
          <strong>{users.filter((user) => user.isActive).length}</strong>
          <span className="summary-caption">De {users.length} cuentas visibles</span>
        </div>
      </div>

      {notice ? <div className="inline-notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Cerrar aviso">×</button></div> : null}
      {error ? <div className="inline-error" role="alert">{error}</div> : null}

      <section className="data-panel" aria-labelledby="users-list-title">
        <div className="panel-heading">
          <div><h2 id="users-list-title">Listado de usuarios</h2><p>Buscá por nombre o correo electrónico.</p></div>
          <form className="search-form" onSubmit={searchUsers}>
            <label className="visually-hidden" htmlFor="user-search">Buscar usuarios</label>
            <input id="user-search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar usuario…" />
            <button className="button button-secondary" type="submit">Buscar</button>
          </form>
        </div>

        <div className="table-wrap">
          <table className="users-table">
            <thead><tr><th>Usuario</th><th>Estado</th><th>Alta</th><th className="actions-heading">Acciones</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="table-message">Cargando usuarios…</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={4} className="table-message">No se encontraron usuarios.</td></tr>
              ) : users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="table-user">
                      <span className="user-avatar table-avatar">{user.displayName.slice(0, 1).toUpperCase()}</span>
                      <span><strong>{user.displayName}</strong><small>{user.email}</small></span>
                    </div>
                  </td>
                  <td><span className={user.isActive ? "status-pill status-active" : "status-pill status-inactive"}>{user.isActive ? "Activa" : "Inactiva"}</span></td>
                  <td className="date-cell">{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button className="text-action" onClick={() => void openUserRoles(user)}>Roles</button>
                      <button className="text-action" onClick={() => openEdit(user)}>Editar</button>
                      <button className="text-action" onClick={() => void toggleUser(user)}>{user.isActive ? "Desactivar" : "Activar"}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-pagination">
          <span>{pagination.total === 0 ? "Sin resultados" : `Mostrando ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(pagination.page * pagination.pageSize, pagination.total)} de ${pagination.total}`}</span>
          <div>
            <button className="button button-secondary button-small" onClick={() => void changePage(pagination.page - 1)} disabled={loading || pagination.page <= 1}>Anterior</button>
            <span className="page-count">Página {pagination.page} de {Math.max(pagination.totalPages, 1)}</span>
            <button className="button button-secondary button-small" onClick={() => void changePage(pagination.page + 1)} disabled={loading || pagination.page >= pagination.totalPages}>Siguiente</button>
          </div>
        </div>
      </section>

      {showCreate ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreate(false); }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-user-title">
            <div className="modal-heading"><div><p className="overline">Nueva cuenta</p><h2 id="create-user-title">Crear usuario</h2></div><button className="modal-close" onClick={() => setShowCreate(false)} aria-label="Cerrar">×</button></div>
            <form className="modal-form" onSubmit={submitCreate}>
              <label htmlFor="new-name">Nombre y apellido</label>
              <input id="new-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={120} required />
              <label htmlFor="new-email">Correo electrónico</label>
              <input id="new-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={320} required />
              <label htmlFor="new-password">Contraseña inicial</label>
              <input id="new-password" type="password" value={initialPassword} onChange={(event) => setInitialPassword(event.target.value)} minLength={14} maxLength={128} autoComplete="new-password" required />
              <p className="field-hint">Debe tener entre 14 y 128 caracteres. La persona podrá usarla para iniciar sesión.</p>
              {formError ? <p className="form-error" role="alert">{formError}</p> : null}
              <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setShowCreate(false)}>Cancelar</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Guardando…" : "Crear usuario"}</button></div>
            </form>
          </section>
        </div>
      ) : null}

      {editingUser ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingUser(null); }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
            <div className="modal-heading"><div><p className="overline">Datos de la cuenta</p><h2 id="edit-user-title">Editar usuario</h2></div><button className="modal-close" onClick={() => setEditingUser(null)} aria-label="Cerrar">×</button></div>
            <form className="modal-form" onSubmit={submitEdit}>
              <label htmlFor="edit-name">Nombre y apellido</label>
              <input id="edit-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={120} required />
              <label htmlFor="edit-email">Correo electrónico</label>
              <input id="edit-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={320} required />
              {formError ? <p className="form-error" role="alert">{formError}</p> : null}
              <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setEditingUser(null)}>Cancelar</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button></div>
            </form>
          </section>
        </div>
      ) : null}

      {selectedUser ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelectedUser(null); setShowGrantRole(false); } }}>
          <section className="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="user-roles-title">
            <div className="modal-heading"><div><p className="overline">Responsabilidades</p><h2 id="user-roles-title">Roles de {selectedUser.displayName}</h2><p className="modal-subtitle">{selectedUser.email}</p></div><button className="modal-close" onClick={() => { setSelectedUser(null); setShowGrantRole(false); }} aria-label="Cerrar">×</button></div>
            {formError ? <p className="form-error" role="alert">{formError}</p> : null}
            {loadingAssignments ? <p className="table-message">Cargando asignaciones…</p> : assignments.length === 0 ? <p className="empty-roles">Este usuario todavía no tiene roles asignados.</p> : (
              <div className="assignment-list">
                {assignments.map((assignment) => (
                  <div className={assignment.revokedAt ? "assignment-row assignment-revoked" : "assignment-row"} key={assignment.id}>
                    <div><strong>{assignment.role.name}</strong><span>{assignment.department ? assignment.department.name : "Alcance global"}</span><small>{assignment.revokedAt ? `Revocado el ${formatDate(assignment.revokedAt)}` : assignment.expiresAt ? `Vence el ${formatDate(assignment.expiresAt)}` : "Sin vencimiento"}</small></div>
                    <div className="assignment-actions"><span className={assignment.revokedAt ? "status-pill status-inactive" : "status-pill status-active"}>{assignment.revokedAt ? "Revocado" : "Activo"}</span>{!assignment.revokedAt ? <button className="text-action danger-action" onClick={() => void revokeAssignment(assignment)}>Revocar</button> : null}</div>
                  </div>
                ))}
              </div>
            )}
            {showGrantRole ? (
              <form className="grant-role-form" onSubmit={submitGrantRole}>
                <h3>Asignar un rol</h3>
                <label htmlFor="role-code">Rol</label>
                <select id="role-code" value={roleCode} onChange={(event) => { setRoleCode(event.target.value); setDepartmentId(""); }} required>
                  <option value="" disabled>Seleccioná un rol</option>
                  {roles.map((role) => <option key={role.code} value={role.code}>{role.name}</option>)}
                </select>
                {selectedRole?.scopeType !== "global" ? (
                  <>
                    <label htmlFor="role-department">Departamento {selectedRole?.scopeType === "department" ? "" : "(opcional)"}</label>
                    <select id="role-department" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} required={selectedRole?.scopeType === "department"}>
                      <option value="">Seleccioná un departamento</option>
                      {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                    </select>
                    {departments.length === 0 ? <p className="field-hint">No hay departamentos disponibles o tu cuenta no tiene permiso para consultarlos.</p> : null}
                  </>
                ) : null}
                <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setShowGrantRole(false)}>Cancelar</button><button type="submit" className="button button-primary" disabled={saving || !selectedRole}>{saving ? "Asignando…" : "Asignar rol"}</button></div>
              </form>
            ) : (
              <div className="modal-actions"><button className="button button-secondary" onClick={() => { setSelectedUser(null); setShowGrantRole(false); }}>Cerrar</button><button className="button button-primary" onClick={startGrantRole} disabled={roles.length === 0}>＋ Asignar rol</button></div>
            )}
          </section>
        </div>
      ) : null}
    </section>
  );
}
