# Canarias System — Cashbox API

# Objetivo

Documentar el módulo de cajas del sistema.

El módulo es responsable de:

* apertura de cajas
* cierre de cajas
* consulta de cajas
* consulta de caja abierta
* consulta de saldo calculado
* control básico de continuidad financiera

---

# Módulo Backend

```text
backend/src/modules/cashbox/
```

El módulo utiliza:

* `CashboxController`
* `CashboxService`
* `CashboxRepository`
* `Cashbox` entity

La gestión de movimientos financieros se encuentra separada en:

```text
backend/src/modules/cash-movements/
```

---

# Endpoint Base

```http
/api/v1/cashbox
```

---

# Roles Permitidos

| Rol         | Acceso |
| ----------- | ------ |
| ADMIN       | Sí     |
| MANAGER     | Sí     |
| SUPER_ADMIN | Sí     |
| SELLER      | No     |
| COLLECTOR   | No     |

Todos los endpoints requieren:

* JWT
* RolesGuard
* SocietyGuard

El `societyId` se obtiene del usuario autenticado.

No se recibe `societyId` en el body para abrir una caja.

---

# Estados de Caja

| Estado | Descripción  |
| ------ | ------------ |
| OPEN   | Caja abierta |
| CLOSED | Caja cerrada |

---

# Endpoints

---

# Listar Cajas

## Endpoint

```http
GET /cashbox
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Objetivo

Obtener las cajas registradas para la sociedad activa.

---

# Response

Devuelve el listado de cajas de la sociedad ordenado por fecha de apertura descendente.

La respuesta incluye la información almacenada en la entidad `Cashbox`.

---

# Obtener Caja Abierta

## Endpoint

```http
GET /cashbox/open
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Objetivo

Obtener la caja actualmente abierta para la sociedad.

---

# Resultado

Si existe una caja abierta:

```text
Cashbox
```

Si no existe:

```http
404 Not Found
```

---

# Obtener Caja

## Endpoint

```http
GET /cashbox/:id
```

---

# Objetivo

Obtener el detalle de una caja específica.

---

# Parámetros

| Parámetro | Tipo |
| --------- | ---- |
| id        | UUID |

---

# Response

Devuelve la información de la caja:

* cashboxId
* societyId
* staffId
* openingDate
* openingBalance
* closingBalance
* status
* closedAt
* notes
* createdAt
* updatedAt

---

# Obtener Saldo

## Endpoint

```http
GET /cashbox/:id/balance
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Objetivo

Obtener el saldo calculado por el sistema para una caja.

---

# Response

```json
{
  "openingBalance": 20000,
  "systemBalance": 85000,
  "declaredClosingBalance": 85000
}
```

---

# Cálculo

El backend calcula:

```text
openingBalance
+
INCOME
-
EXPENSE
```

Las transferencias entre cuentas no modifican el total de la sociedad ni el
saldo declarado al cierre.

---

# Abrir Caja

## Endpoint

```http
POST /cashbox
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Objetivo

Abrir una nueva caja para la sociedad.

No puede existir otra caja abierta para la misma sociedad.

---

# Request

```json
{
  "notes": "Apertura del período"
}
```

---

# Validaciones

| Campo | Regla |
| --- | --- |
| notes | opcional |

---

# Resultado Operativo

Al abrir una caja:

* se asocia a la sociedad del usuario;
* se registra el usuario responsable;
* se registra la fecha de apertura;
* el saldo inicial se toma del cierre anterior, o es cero si no existe;
* el estado pasa a `OPEN`.

---

# Restricción

Si la sociedad ya posee una caja abierta:

```http
409 Conflict
```

---

# Cerrar Caja

## Endpoint

```http
PATCH /cashbox/:id/close
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Objetivo

Cerrar la caja correspondiente al período operativo.

---

# Request

```json
{
  "closingBalance": 85000,
  "notes": "Cierre diario"
}
```

---

# Validaciones

| Campo          | Regla                      |
| -------------- | -------------------------- |
| closingBalance | requerido, número mayor o igual a cero |
| notes          | opcional                   |

---

# Resultado Operativo

Al cerrar la caja:

* el estado pasa a `CLOSED`;
* se registra la fecha de cierre;
* el saldo declarado debe coincidir con el saldo calculado por backend;

La operación no elimina movimientos ni reinicia el saldo.

---

# Diferencias de Cierre

Si los importes difieren, el backend rechaza el cierre. La corrección se realiza
mediante los movimientos financieros trazables; no se alteran movimientos
originales para forzar la coincidencia.

---

# Trazabilidad de Movimientos

Los movimientos financieros que originan el saldo de una caja deben conservar su registro original.

Una diferencia detectada durante el cierre no implica modificar, eliminar ni reemplazar los movimientos que la originaron.

Las correcciones deberán realizarse mediante los registros y operaciones correspondientes, conservando la trazabilidad de los movimientos originales y de las modificaciones posteriores.

---

# Continuidad de Saldo

El cierre de una caja no significa retirar físicamente el dinero.

Ejemplo:

```text
Día 1
Saldo final: $60.000

Día 2
Saldo inicial: $60.000
```

La continuidad del saldo no representa una transferencia.

---

# Relación con Movimientos

Los movimientos financieros se registran mediante:

```http
/api/v1/cash-movements
```

La caja utiliza dichos movimientos para calcular el saldo del sistema.

---

# Relación con Stock

El reingreso de productos recuperados o devueltos al inventario se registra desde el módulo Stock.

Cashbox no es responsable de registrar el reingreso físico de productos ni de modificar las cantidades disponibles en inventario.

Cuando corresponda un impacto financiero relacionado con una devolución o recuperación, este deberá gestionarse mediante los movimientos financieros correspondientes, conservando la trazabilidad de la operación original.

---

# Relación con Rendiciones

El sistema posee además el módulo:

```http
/api/v1/settlements
```

Permite:

* listar liquidaciones;
* consultar una liquidación;
* generar una liquidación a partir de un cierre validado;
* validar o rechazar una liquidación.

Al validar el cierre/rendición de un cobrador, se registra un ingreso único en
la cuenta financiera seleccionada por Administración. La validación de una
liquidación posterior no vuelve a ingresar el mismo dinero.

---

# Seguridad

* JWT obligatorio.
* Roles mediante `RolesGuard`.
* Sociedad mediante `SocietyGuard`.
* El `societyId` se obtiene del usuario autenticado.

---

# Consideraciones Actuales

El sistema utiliza cajas como períodos operativos y cuentas financieras
configurables como distribución del dinero:

* caja;
* cuenta bancaria;
* Mercado Pago;
* Fondo de Gestión.

El saldo de caja es la suma calculada de las cuentas.

---

# Estado Actual

Módulo existente.

Implementado:

* apertura;
* cierre;
* consulta;
* consulta de caja abierta;
* cálculo de saldo;
* control transaccional de una caja abierta por sociedad;
* continuidad automática del saldo entre períodos;
* cierre que exige igualdad entre saldo declarado y saldo calculado;
* cuentas financieras y transferencias implementadas en las rutas documentadas.

Documento actualizado Sprint 05.