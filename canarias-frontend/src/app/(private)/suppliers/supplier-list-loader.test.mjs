import assert from "node:assert/strict";
import test from "node:test";
import { createSupplierListLoader } from "./supplier-list-loader.ts";

function setup() {
  const state = { suppliers: [], loading: false, error: "" };
  const requests = [];
  const loader = createSupplierListLoader(
    (activeOnly) => new Promise((resolve, reject) => {
      requests.push({ activeOnly, resolve, reject });
    }),
    {
      setSuppliers: (suppliers) => { state.suppliers = suppliers; },
      setLoading: (loading) => { state.loading = loading; },
      setError: (error) => { state.error = error; },
    },
  );
  return { state, requests, loader };
}

test("mantiene activos e inactivos si la consulta anterior llega después", async () => {
  const { state, requests, loader } = setup();
  const activeRequest = loader.load();
  const allRequest = loader.setShowInactive(true);
  assert.deepEqual(requests.map((request) => request.activeOnly), [true, false]);

  const all = [{ name: "Activo", active: true }, { name: "Inactivo", active: false }];
  requests[1].resolve(all);
  await allRequest;
  requests[0].resolve([all[0]]);
  await activeRequest;

  assert.deepEqual(state, { suppliers: all, loading: false, error: "" });
});

test("descarta errores y finalizaciones anteriores al volver a solo activos", async () => {
  const { state, requests, loader } = setup();
  const allRequest = loader.setShowInactive(true);
  const activeRequest = loader.setShowInactive(false);
  assert.deepEqual(requests.map((request) => request.activeOnly), [false, true]);

  requests[0].reject(new Error("Error de consulta anterior"));
  await allRequest;
  assert.deepEqual(state, { suppliers: [], loading: true, error: "" });

  const active = [{ name: "Activo", active: true }];
  requests[1].resolve(active);
  await activeRequest;
  assert.deepEqual(state, { suppliers: active, loading: false, error: "" });
});

test("mantiene solo activos si la consulta con inactivos llega después", async () => {
  const { state, requests, loader } = setup();
  const allRequest = loader.setShowInactive(true);
  const activeRequest = loader.setShowInactive(false);
  const active = [{ name: "Activo", active: true }];

  requests[1].resolve(active);
  await activeRequest;
  requests[0].resolve([...active, { name: "Inactivo", active: false }]);
  await allRequest;
  assert.deepEqual(state, { suppliers: active, loading: false, error: "" });
});

test("ante un error del filtro actual no conserva la lista del filtro anterior", async () => {
  const { state, requests, loader } = setup();
  const initialRequest = loader.load();
  requests[0].resolve([{ name: "Activo", active: true }]);
  await initialRequest;

  const allRequest = loader.setShowInactive(true);
  requests[1].reject(new Error("Error de carga"));
  await allRequest;
  assert.deepEqual(state, { suppliers: [], loading: false, error: "Error de carga" });

  const retry = loader.load();
  assert.equal(requests[2].activeOnly, false);
  requests[2].resolve([{ name: "Inactivo", active: false }]);
  await retry;
  assert.deepEqual(state.suppliers, [{ name: "Inactivo", active: false }]);
});

test("una respuesta anterior no reemplaza el error del filtro actual", async () => {
  const { state, requests, loader } = setup();
  const previous = loader.load();
  const current = loader.setShowInactive(true);
  requests[1].reject(new Error("Error de carga"));
  await current;
  requests[0].resolve([{ name: "Activo", active: true }]);
  await previous;
  assert.deepEqual(state, { suppliers: [], loading: false, error: "Error de carga" });
});

test("descarta respuestas pendientes al desmontar el listado", async () => {
  const { state, requests, loader } = setup();
  const request = loader.load();
  loader.invalidate();
  requests[0].resolve([{ name: "Activo", active: true }]);
  await request;
  assert.deepEqual(state, { suppliers: [], loading: true, error: "" });
});
