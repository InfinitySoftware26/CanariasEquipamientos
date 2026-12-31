import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadModule(path, dependencies = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const moduleRecord = { exports: {} };
  const requireDependency = (name) => {
    if (!(name in dependencies)) throw new Error(`Dependencia no simulada: ${name}`);
    return dependencies[name];
  };
  const run = vm.runInThisContext(`(function(exports, require, module) { ${compiled}\n})`);
  run(moduleRecord.exports, requireDependency, moduleRecord);
  return moduleRecord.exports;
}

const { StaffRole } = loadModule("../types/auth.types.ts");
const { getCreatableRoles } = loadModule("../permissions/staff.permissions.ts", {
  "@/types/auth.types": { StaffRole },
});

test("solo SUPER_ADMIN puede seleccionar SUPER_ADMIN y se conserva la matriz de creación", () => {
  assert.deepEqual(getCreatableRoles(StaffRole.SUPER_ADMIN), [
    StaffRole.SUPER_ADMIN, StaffRole.MANAGER, StaffRole.ADMIN, StaffRole.SELLER, StaffRole.COLLECTOR,
  ]);
  assert.deepEqual(getCreatableRoles(StaffRole.MANAGER), [
    StaffRole.ADMIN, StaffRole.SELLER, StaffRole.COLLECTOR,
  ]);
  assert.deepEqual(getCreatableRoles(StaffRole.ADMIN), [StaffRole.SELLER, StaffRole.COLLECTOR]);
  assert.deepEqual(getCreatableRoles(StaffRole.SELLER), []);
  assert.deepEqual(getCreatableRoles(StaffRole.COLLECTOR), []);
});

test("envía SUPER_ADMIN al endpoint específico sin campo role y mantiene el flujo general", async () => {
  const calls = [];
  const { createStaff } = loadModule("./staff.service.ts", {
    "@/types/auth.types": { StaffRole },
    "@/store/auth.store": { useAuthStore: { getState: () => ({ accessToken: "token-prueba" }) } },
    "./apiFetch.service": {
      apiFetch: async (url, options) => {
        calls.push({ url, options });
        return { ok: true, json: async () => ({ data: { staffId: "test" } }) };
      },
    },
  });
  const data = {
    name: "Prueba", dni: "12345678", email: "prueba@example.test",
    password: "Password123", phone: "123", societyId: "sociedad",
  };
  await createStaff({ ...data, role: StaffRole.SUPER_ADMIN });
  assert.equal(calls[0].url, "/staff/super-admin");
  assert.deepEqual(JSON.parse(calls[0].options.body), data);

  for (const role of [StaffRole.MANAGER, StaffRole.ADMIN, StaffRole.SELLER, StaffRole.COLLECTOR]) {
    await createStaff({ ...data, role });
    const call = calls.at(-1);
    assert.equal(call.url, "/staff");
    assert.deepEqual(JSON.parse(call.options.body), { ...data, role });
  }
});

test("informa los errores de sociedad devueltos por el backend", async () => {
  const { createStaff } = loadModule("./staff.service.ts", {
    "@/types/auth.types": { StaffRole },
    "@/store/auth.store": { useAuthStore: { getState: () => ({ accessToken: "token-prueba" }) } },
    "./apiFetch.service": {
      apiFetch: async () => ({
        ok: false,
        text: async () => JSON.stringify({ message: "No tenés acceso a la sociedad activa" }),
      }),
    },
  });
  await assert.rejects(
    createStaff({ role: StaffRole.SUPER_ADMIN }),
    /No tenés acceso a la sociedad activa/,
  );
});

test("el formulario valida y envía la sociedad activa, o bloquea el alta si falta", async () => {
  const { validateStaff } = loadModule("../validators/staff.validator.ts");
  let selectedSocietyId = "sociedad-activa";
  const states = [];
  let cursor = 0;
  const calls = [];
  const routes = [];
  const { useCreateStaff: createHook } = loadModule("../hooks/staff/useCreateStaff.ts", {
    react: {
      useState: (initial) => {
        const index = cursor++;
        if (!(index in states)) states[index] = initial;
        return [states[index], (value) => {
          states[index] = typeof value === "function" ? value(states[index]) : value;
        }];
      },
    },
    "next/navigation": { useRouter: () => ({ push: (route) => routes.push(route) }) },
    "@/services/staff.service": { createStaff: async (payload) => calls.push(payload) },
    "@/types/auth.types": { StaffRole },
    "@/store/auth.store": { useAuthStore: (selector) => selector({ selectedSocietyId }) },
    "@/validators/staff.validator": { validateStaff },
  });
  const render = () => {
    cursor = 0;
    return createHook();
  };
  render().updateField("role", StaffRole.SUPER_ADMIN);
  const fields = {
    name: "Prueba", dni: "12345678", email: "prueba@example.test",
    password: "Password123", phone: "123",
  };
  for (const [field, value] of Object.entries(fields)) {
    render().updateField(field, value);
    assert.equal(render().errors.societyId, undefined);
  }
  await render().handleSubmit();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].societyId, selectedSocietyId);
  assert.deepEqual(render().errors, {});
  assert.deepEqual(routes, ["/staff"]);

  selectedSocietyId = null;
  render().updateField("name", "Otra prueba");
  assert.equal(render().errors.societyId, "Debe seleccionar una sociedad.");
  await render().handleSubmit();
  assert.equal(calls.length, 1);
});
