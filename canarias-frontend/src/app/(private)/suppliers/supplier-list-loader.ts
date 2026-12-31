import type { Supplier } from "@/types/suppliers/supplier.types";

type SupplierListHandlers = {
  setSuppliers: (suppliers: Supplier[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string) => void;
};

export function createSupplierListLoader(
  getSuppliers: (activeOnly: boolean) => Promise<Supplier[]>,
  { setSuppliers, setLoading, setError }: SupplierListHandlers,
) {
  let showInactive = false;
  let requestId = 0;

  async function load() {
    const currentRequest = ++requestId;
    setLoading(true);
    setError("");
    try {
      const suppliers = await getSuppliers(!showInactive);
      if (currentRequest === requestId) setSuppliers(suppliers);
    } catch (error) {
      if (currentRequest === requestId) {
        setError(error instanceof Error ? error.message : "No se pudieron cargar los proveedores.");
      }
    } finally {
      if (currentRequest === requestId) setLoading(false);
    }
  }

  return {
    load,
    setShowInactive(value: boolean) {
      showInactive = value;
      setSuppliers([]);
      return load();
    },
    invalidate() {
      requestId++;
    },
  };
}
