# Integración Back ↔ Front — Cash Movements

# Objetivo

Documentar el contrato de integración entre Backend y Frontend para el registro y consulta de movimientos financieros.

El módulo permite registrar y consultar:

* ingresos;
* egresos;
* transferencias.

Cada movimiento pertenece a una sociedad y se asocia a la cuenta financiera afectada. El saldo total de caja de la sociedad es la suma de los saldos de todas sus cuentas.

---

# Módulo

CashMovementsModule

---

# Base URL

Todos los endpoints utilizan el prefijo global:

```text
/api/v1
```

Ejemplo:

```text
http://localhost:3001/api/v1
```

---

# Endpoints Disponibles

## Obtener Movimientos

### GET /cash-movements

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Descripción:

Obtiene los movimientos financieros disponibles dentro de la sociedad activa.

---

### Filtrar por Cuenta

```http
GET /cash-movements?accountId=uuid
```

Descripción:

Obtiene los movimientos asociados a una cuenta financiera específica de la sociedad activa.

---

### Filtrar por Fecha

```http
GET /cash-movements?from=2026-10-01&to=2026-10-04
```

Descripción:

Obtiene los movimientos de la sociedad dentro del período indicado.

---

# Registrar Movimiento

### POST /cash-movements

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Body:

```json
{
  "accountId": "uuid",
  "type": "expense",
  "amount": 5000,
  "concept": "Compra de insumos de oficina"
}
```

---

# Campos

| Campo                    | Tipo   | Obligatorio |
| ------------------------ | ------ | ----------- |
| type                     | enum   | Sí          |
| amount                   | number | Sí          |
| concept                  | string | Sí          |
| relatedPaymentId         | UUID   | No          |
| relatedSettlementId      | UUID   | No          |
| relatedSupplierPaymentId | UUID   | No          |

Para `income` y `expense` se requiere `accountId`. Para `transfer` se requieren `originAccountId` y `destinationAccountId`. La sociedad y el usuario responsable se obtienen del contexto autenticado. El importe debe ser positivo y cada movimiento debe conservar su fecha y las referencias de origen que correspondan.

---

# Tipos de Movimiento

```text
income
expense
transfer
```

---

# INCOME

Representa dinero que ingresa a una cuenta financiera. Aumenta el saldo de esa cuenta y el saldo total de caja de la sociedad.

Ejemplo:

```json
{
  "accountId": "uuid",
  "type": "income",
  "amount": 15000,
  "concept": "Cobranza"
}
```

---

# EXPENSE

Representa dinero que sale de una cuenta financiera. Disminuye el saldo de esa cuenta y el saldo total de caja de la sociedad.

Ejemplo:

```json
{
  "accountId": "uuid",
  "type": "expense",
  "amount": 5000,
  "concept": "Compra de insumos"
}
```

---

# TRANSFER

El tipo `transfer` representa el traslado de dinero entre dos cuentas financieras. El movimiento debe identificar origen, destino, importe, concepto, usuario responsable y fecha.

```json
{
  "type": "transfer",
  "originAccountId": "uuid",
  "destinationAccountId": "uuid",
  "amount": 10000,
  "concept": "Transferencia entre cuentas"
}
```

La transferencia disminuye el saldo de la cuenta origen y aumenta el de la cuenta destino, sin modificar el saldo total de caja de la sociedad. Los cierres diarios se realizan sobre ese total. El saldo que continúa de un período al siguiente no se registra como transferencia.

---

# Relación con Pagos

Un movimiento puede relacionarse con un pago de cliente mediante:

```json
{
  "relatedPaymentId": "uuid"
}
```

Esto permite mantener la trazabilidad entre el movimiento financiero y la cobranza.

Los ingresos de cobranzas deberán conservar, cuando corresponda, la referencia al pago, la rendición y el cierre del cobrador. La validación de una rendición deberá producir un único ingreso financiero.

---

# Relación con Pagos a Proveedores

Un movimiento puede relacionarse con un pago a proveedor mediante:

```json
{
  "relatedSupplierPaymentId": "uuid"
}
```

El pago deberá quedar asociado a un proveedor y el egreso permitirá identificar:

* proveedor y pago relacionado;
* importe efectivamente abonado y fecha;
* cuenta afectada y método de pago;
* concepto u observaciones y usuario responsable.

La relación deberá permitir consultar el egreso desde el historial del proveedor y el detalle del pago desde el movimiento, sin duplicar el pago.

---

# Flujo de Consulta

El Frontend deberá utilizar:

```text
GET /cash-movements
```

para obtener los movimientos de la sociedad.

Para una cuenta financiera específica:

```text
GET /cash-movements?accountId=:id
```

Para una consulta temporal:

```text
GET /cash-movements?from=:date&to=:date
```

---

# Flujo de Registro

```text
Frontend
   ↓
Formulario de movimiento
   ↓
POST /cash-movements
   ↓
Backend valida
   ↓
Movimiento registrado
   ↓
Backend actualiza el cálculo del saldo
```

El Frontend no deberá actualizar manualmente el saldo financiero como fuente de verdad.

---

# Integración con Caja

Los movimientos de ingreso y egreso modifican el saldo de la cuenta financiera afectada y, por lo tanto, el total de caja. Las transferencias entre cuentas solo cambian la distribución de los saldos y no modifican el total. La caja obtiene de Backend la suma de los saldos de todas las cuentas de la sociedad.

El cierre diario se realiza sobre el saldo total de caja. El saldo de apertura de un período corresponde automáticamente al saldo total del cierre anterior; no se registra como movimiento ni como transferencia.

```text
Cashbox
   ↓
Cash Movements
   ↓
Saldo calculado
```

---

# Integración con Rendiciones

Al validar una rendición, se deberá registrar un único ingreso en la cuenta financiera correspondiente. Este ingreso aumenta el total de caja. El movimiento deberá referenciar la rendición y el cierre del cobrador que le dieron origen.

---

# Manejo de Errores

El Frontend deberá contemplar como mínimo:

| Código | Situación              |
| ------ | ---------------------- |
| 400    | Datos inválidos        |
| 401    | Usuario no autenticado |
| 403    | Usuario sin permisos   |
| 404    | Recurso inexistente    |

---

# Estado

El contrato sigue las reglas de movimientos, cuentas, saldos, rendiciones y pagos a proveedores definidas en Business Rules.
