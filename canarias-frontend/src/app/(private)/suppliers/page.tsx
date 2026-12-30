"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, X } from "lucide-react";

import {
  createSupplier,
  deactivateSupplier,
  getSuppliers,
  updateSupplier,
} from "@/services/suppliers/suppliers.service";
import { Supplier, SupplierPayload } from "@/types/suppliers/supplier.types";
import { StaffRole } from "@/types/auth.types";
import { useAuthStore } from "@/store/auth.store";

const EMPTY_FORM: SupplierPayload = { name: "" };
const inputClass =
  "h-11 w-full rounded-xl border border-white/10 bg-[#0B1220] px-3 text-white outline-none placeholder:text-white/30 focus:border-[#F5A300]";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5A300] px-4 py-2.5 font-semibold text-[#111827] transition hover:bg-[#ffb21c] disabled:cursor-not-allowed disabled:opacity-50";

export default function SuppliersPage() {
  const activeRole = useAuthStore((state) => state.activeRole);
  const canManage = [
    StaffRole.ADMIN,
    StaffRole.MANAGER,
    StaffRole.SUPER_ADMIN,
  ].includes(activeRole as StaffRole);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierPayload>(EMPTY_FORM);

  const loadSuppliers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuppliers(await getSuppliers(!showInactive));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los proveedores.",
      );
    } finally {
      setLoading(false);
    }
  }, [showInactive]);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  const filteredSuppliers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return suppliers;
    return suppliers.filter((supplier) =>
      [
        supplier.name,
        supplier.taxId,
        supplier.email,
        supplier.phone,
      ].some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [search, suppliers]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setError("");
  }

  function startEdit(supplier: Supplier) {
    setEditing(supplier);
    setForm({
      name: supplier.name,
      taxId: supplier.taxId ?? "",
      phone: supplier.phone ?? "",
      email: supplier.email ?? "",
      address: supplier.address ?? "",
    });
    setFormOpen(true);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value.trim()]),
    ) as SupplierPayload;

    try {
      if (editing) {
        await updateSupplier(editing.supplierId, payload);
      } else {
        await createSupplier(payload);
      }
      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await loadSuppliers();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar el proveedor.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(supplier: Supplier) {
    if (!window.confirm(`¿Desactivar a ${supplier.name}?`)) return;
    setError("");
    try {
      await deactivateSupplier(supplier.supplierId);
      await loadSuppliers();
    } catch (deactivateError) {
      setError(
        deactivateError instanceof Error
          ? deactivateError.message
          : "No se pudo desactivar el proveedor.",
      );
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Proveedores</h1>
          <p className="mt-2 text-white/60">
            Administrá los datos de contacto de los proveedores de la sociedad.
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={startCreate} className={buttonClass}>
            <Plus size={18} />
            Nuevo proveedor
          </button>
        )}
      </header>

      {formOpen && canManage && (
        <form
          onSubmit={submit}
          className="space-y-5 rounded-2xl border border-white/10 bg-[#101927] p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-white">
              {editing ? "Editar proveedor" : "Nuevo proveedor"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar formulario"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5 text-sm text-white/70">
              Nombre *
              <input
                required
                autoFocus
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                className={inputClass}
                maxLength={150}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              CUIT / identificación fiscal
              <input
                value={form.taxId ?? ""}
                onChange={(event) =>
                  setForm({ ...form, taxId: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Teléfono
              <input
                value={form.phone ?? ""}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70">
              Correo electrónico
              <input
                type="email"
                value={form.email ?? ""}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                className={inputClass}
              />
            </label>
            <label className="space-y-1.5 text-sm text-white/70 sm:col-span-2">
              Dirección
              <input
                value={form.address ?? ""}
                onChange={(event) =>
                  setForm({ ...form, address: event.target.value })
                }
                className={inputClass}
              />
            </label>
          </div>

          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className={buttonClass}>
              {saving ? "Guardando..." : editing ? "Guardar cambios" : "Crear proveedor"}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-white/70 hover:bg-white/5"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#101927] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, identificación, correo o teléfono"
              className={`${inputClass} pl-10`}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(event) => setShowInactive(event.target.checked)}
            />
            Mostrar inactivos
          </label>
        </div>

        {error && !formOpen && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
            <span role="alert">{error}</span>
            <button
              type="button"
              onClick={() => void loadSuppliers()}
              className="font-semibold underline"
            >
              Reintentar
            </button>
          </div>
        )}
        {loading ? (
          <p className="py-8 text-center text-white/60">Cargando proveedores...</p>
        ) : filteredSuppliers.length === 0 ? (
          <p className="py-8 text-center text-white/50">
            No hay proveedores para mostrar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="px-3 py-3">Proveedor</th>
                  <th className="px-3 py-3">Identificación</th>
                  <th className="px-3 py-3">Contacto</th>
                  <th className="px-3 py-3">Estado</th>
                  {canManage && <th className="px-3 py-3 text-right">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.supplierId} className="text-white/80">
                    <td className="px-3 py-4">
                      <p className="font-medium text-white">{supplier.name}</p>
                      <p className="mt-1 text-xs text-white/40">
                        {supplier.address || "Sin dirección"}
                      </p>
                    </td>
                    <td className="px-3 py-4">{supplier.taxId || "—"}</td>
                    <td className="px-3 py-4">
                      <p>{supplier.phone || "Sin teléfono"}</p>
                      <p className="mt-1 text-xs text-white/40">
                        {supplier.email || "Sin correo"}
                      </p>
                    </td>
                    <td className="px-3 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs ${supplier.active ? "bg-emerald-500/10 text-emerald-300" : "bg-white/10 text-white/50"}`}>
                        {supplier.active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(supplier)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-white/70 hover:bg-white/5"
                          >
                            <Pencil size={14} /> Editar
                          </button>
                          {supplier.active && (
                            <button
                              type="button"
                              onClick={() => void handleDeactivate(supplier)}
                              className="rounded-lg border border-red-400/20 px-3 py-2 text-red-300 hover:bg-red-500/10"
                            >
                              Desactivar
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
