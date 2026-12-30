"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { AddButtonLink } from "@/components/button/AddButtonLink";
import { getProducts } from "@/services/product.service";
import { Product } from "@/types/products/product.types";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getProducts()
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "No se pudieron cargar los productos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return products.filter((product) =>
      [product.name, product.brand, product.model].some((value) =>
        value.toLocaleLowerCase().includes(query),
      ),
    );
  }, [products, search]);

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Productos</h1>
          <p className="mt-2 text-sm text-white/60">Administración de productos activos.</p>
        </div>
        <AddButtonLink href="/products/new"><Plus className="mr-2 h-5 w-5" />Nuevo producto</AddButtonLink>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
        <input
          aria-label="Buscar productos"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nombre, marca o modelo..."
          className="h-11 w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-3 text-white outline-none placeholder:text-white/30 focus:border-[#F5A300]"
        />
      </div>

      {loading && <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center">Cargando productos...</div>}
      {!loading && error && <div role="alert" className="rounded-3xl border border-red-500/30 bg-red-500/10 p-6 text-red-300">{error}</div>}
      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center text-white/60">
          {search.trim() ? "No se encontraron productos para la búsqueda." : "No hay productos activos."}
        </div>
      )}
      {!loading && !error && filtered.length > 0 && (
        <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/5">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-white/10 text-white/60">
              <tr><th className="p-4">Nombre</th><th className="p-4">Marca</th><th className="p-4">Estado</th><th className="p-4"><span className="sr-only">Detalle</span></th></tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.productId} className="border-b border-white/5 last:border-0">
                  <td className="p-4 font-medium text-white">{product.name}</td>
                  <td className="p-4 text-white/70">{product.brand}</td>
                  <td className="p-4 text-green-300">Activo</td>
                  <td className="p-4 text-right"><Link className="text-[#F5A300] hover:underline" href={`/products/${product.productId}`}>Ver detalle</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
