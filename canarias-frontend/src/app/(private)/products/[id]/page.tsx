"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { DangerButton } from "@/components/button/DangerButton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { InfoDialog } from "@/components/ui/info-dialog";
import { getFinancingPlans, getPromotions } from "@/services/financing/financing.service";
import { deactivateProduct, getProduct, getSuppliers } from "@/services/product.service";
import { Product } from "@/types/products/product.types";
import { Supplier } from "@/types/suppliers/supplier.types";

type Association = { id: string; name: string };

const associationClassName =
  "rounded-2xl border border-[#F5A300]/30 bg-[#F5A300]/5 p-4 text-white/80";

export default function ProductDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [product, setProduct] = useState<Product | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [plans, setPlans] = useState<Association[]>([]);
  const [promotions, setPromotions] = useState<Association[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [relationsError, setRelationsError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) return;

    Promise.allSettled([getProduct(id), getFinancingPlans(), getPromotions(), getSuppliers()])
      .then(([productResult, plansResult, promotionsResult, suppliersResult]) => {
        if (!active) return;
        if (productResult.status === "fulfilled") {
          setProduct(productResult.value);
        } else {
          setError(productResult.reason instanceof Error ? productResult.reason.message : "No se pudo cargar el producto.");
        }
        if (plansResult.status === "fulfilled") {
          setPlans(plansResult.value.filter((plan) => plan.isGlobal || plan.products.some((item) => item.productId === id))
            .map((plan) => ({ id: plan.financingPlanId, name: plan.name })));
        }
        if (promotionsResult.status === "fulfilled") {
          setPromotions(promotionsResult.value.filter((promotion) =>
            promotion.products.some((item) => item.productId === id) ||
            (promotion.financingPlanId
              ? !!promotion.plan && (
                promotion.plan.isGlobal ||
                promotion.plan.products.some((item) => item.productId === id)
              )
              : promotion.isGlobal),
          )
            .map((promotion) => ({ id: promotion.promotionId, name: promotion.name })));
        }
        if (suppliersResult.status === "fulfilled") {
          setSuppliers(suppliersResult.value);
        } else {
          setSupplierError("No se pudo cargar el proveedor asociado.");
        }
        if (plansResult.status === "rejected" || promotionsResult.status === "rejected") {
          setRelationsError("No se pudieron cargar todas las asociaciones de planes y promociones.");
        }
      })
      .catch(() => {
        if (active) setRelationsError("No se pudieron cargar todas las asociaciones de planes y promociones.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function handleDeactivate() {
    if (!product || deactivating) return;
    try {
      setDeactivating(true);
      setActionError(null);
      await deactivateProduct(product.productId);
      setProduct({ ...product, status: "inactive" });
      setConfirmOpen(false);
      setSuccessOpen(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "No se pudo desactivar el producto.");
    } finally {
      setDeactivating(false);
    }
  }

  if (!id) return <div role="alert" className="text-red-300">Identificador de producto inválido.</div>;
  if (loading) return <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center">Cargando producto...</div>;
  if (error || !product) return <div role="alert" className="rounded-3xl border border-red-500/30 bg-red-500/10 p-6 text-red-300">{error ?? "No se pudo cargar el producto."}</div>;

  const formatPrice = (value: number | string) => Number(value).toLocaleString("es-AR", {
    style: "currency", currency: "ARS",
  });
  const supplier = suppliers.find((item) => item.supplierId === product.supplierId);

  return (
    <section className="space-y-8">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">{product.name}</h1>
            <p className="mt-2 text-white/60">{product.brand} · {product.model}</p>
            <p className={`mt-4 text-sm ${product.status === "active" ? "text-green-300" : "text-white/60"}`}>
              {product.status === "active" ? "Activo" : "Inactivo"}
            </p>
          </div>
          {product.status === "active" && (
            <DangerButton onClick={() => setConfirmOpen(true)} disabled={deactivating}>Desactivar</DangerButton>
          )}
        </div>
        {actionError && <p role="alert" className="mt-5 rounded-xl bg-red-500/10 p-4 text-red-300">{actionError}</p>}
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
        <h2 className="text-xl font-semibold text-white">Datos del producto</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-white/50">Categoría</dt><dd className="mt-1 text-white">{product.category || "Sin categoría"}</dd></div>
          <div>
            <dt className="text-sm text-white/50">Proveedor</dt>
            <dd className="mt-1 text-white">
              {!product.supplierId ? "Sin proveedor" : supplierError ? (
                <span role="alert" className="text-red-300">{supplierError}</span>
              ) : supplier ? `${supplier.name}${supplier.active ? "" : " (inactivo)"}` : (
                <span role="alert" className="text-red-300">Proveedor no disponible</span>
              )}
            </dd>
          </div>
          <div><dt className="text-sm text-white/50">Precio de venta</dt><dd className="mt-1 text-white">{formatPrice(product.price)}</dd></div>
          <div><dt className="text-sm text-white/50">Costo de compra</dt><dd className="mt-1 text-white">{product.costPrice != null ? formatPrice(product.costPrice) : "No informado"}</dd></div>
          <div><dt className="text-sm text-white/50">Descripción</dt><dd className="mt-1 whitespace-pre-wrap text-white">{product.description || "Sin descripción"}</dd></div>
        </dl>
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/5 p-8">
        <h2 className="text-xl font-semibold text-white">Planes y promociones</h2>
        {relationsError && <p role="alert" className="mt-4 text-red-300">{relationsError}</p>}
        {!relationsError && plans.length === 0 && promotions.length === 0 && (
          <p className="mt-4 text-white/60">No posee planes ni promociones asociados.</p>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {plans.map((plan) => <li key={`plan-${plan.id}`} className={associationClassName}>Pertenece al plan {plan.name}</li>)}
          {promotions.map((promotion) => <li key={`promotion-${promotion.id}`} className={associationClassName}>Pertenece a la promoción {promotion.name}</li>)}
        </ul>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Desactivar producto"
        description={`¿Deseás desactivar el producto "${product.name}"?`}
        confirmText="Desactivar"
        cancelText="Cancelar"
        destructive
        loading={deactivating}
        onConfirm={handleDeactivate}
      />
      <InfoDialog open={successOpen} onOpenChange={setSuccessOpen} title="Producto desactivado" description="El producto se desactivó correctamente." />
    </section>
  );
}
