# Integración Back ↔ Front — Cashbox

# Objetivo

Documentar el contrato de integración entre Backend y Frontend para la gestión de cajas.

La caja representa el saldo total de la sociedad, calculado como la suma de los saldos de todas sus cuentas financieras. El módulo permite consultar, abrir, cerrar y obtener ese total dentro del contexto de la sociedad activa.

---

# Módulo

CashboxModule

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

## Obtener Cajas

### GET /cashbox

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Descripción:

Obtiene las cajas registradas dentro de la sociedad activa.

El `societyId` se obtiene del usuario autenticado y no debe enviarse desde el Frontend.

---

## Obtener Caja Abierta

### GET /cashbox/open

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Descripción:

Obtiene la caja actualmente abierta para la sociedad activa.

Si no existe una caja abierta, Backend devuelve el resultado correspondiente.

---

## Obtener Caja

### GET /cashbox/:id

Permisos:

* Usuario autenticado con acceso al módulo.

Descripción:

Obtiene el detalle de una caja específica.

El parámetro `id` corresponde al UUID de la caja.

---

## Obtener Saldo

### GET /cashbox/:id/balance

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Descripción:

Obtiene el saldo calculado por Backend para una caja.

El valor corresponde al total de los saldos de todas las cuentas financieras de la sociedad, no al saldo de una cuenta individual. El Frontend no debe calcularlo por cuenta propia.

---

## Abrir Caja

### POST /cashbox

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Body:

```json
{
  "notes": "Apertura de caja"
}
```

Campos:

| Campo | Tipo   | Obligatorio |
| ----- | ------ | ----------- |
| notes | string | No          |

Descripción:

Permite abrir una caja para la sociedad activa.

Backend obtiene la sociedad y el usuario responsable desde el contexto autenticado.

No se solicita ni permite cargar un saldo inicial. El saldo total de apertura se asigna automáticamente desde el cierre diario anterior; si no existe un cierre anterior, comienza en cero. Una sociedad no podrá mantener más de una caja operativa abierta al mismo tiempo.

---

## Cerrar Caja

### PATCH /cashbox/:id/close

Permisos:

* ADMIN
* MANAGER
* SUPER_ADMIN

Body:

```json
{
  "closingBalance": 85000,
  "notes": "Cierre diario"
}
```

Campos:

| Campo          | Tipo   | Obligatorio |
| -------------- | ------ | ----------- |
| closingBalance | number | Sí          |
| notes          | string | No          |

Descripción:

Cierra la caja correspondiente al período operativo.

La operación no elimina movimientos ni reinicia el saldo.

El `closingBalance` representa el saldo total declarado de todas las cuentas de la sociedad. Backend deberá conservar el saldo total inicial, el saldo total calculado, el saldo total declarado y la fecha de cierre.

El cierre solo podrá confirmarse si `closingBalance` coincide con el saldo total calculado por Backend. Si existe una diferencia, deberá resolverse antes de cerrar la caja.

---

# Flujo Frontend

El flujo esperado para la integración es:

```text
Frontend
   ↓
GET /cashbox/open
   ↓
Caja abierta
   ↓
GET /cashbox/:id/balance
   ↓
Mostrar saldo calculado
   ↓
Operación diaria
   ↓
PATCH /cashbox/:id/close
   ↓
Caja cerrada
```

---

# Apertura de Caja

El Frontend deberá solicitar:

* observaciones opcionales.

No deberá solicitar `societyId`.

Backend determina automáticamente la sociedad correspondiente.

El saldo total inicial no es editable y corresponde al saldo total del cierre diario anterior o a cero si no existe un cierre previo.

---

# Cierre de Caja

El Frontend deberá permitir ingresar:

* saldo declarado;
* observaciones opcionales.

El saldo total calculado deberá obtenerse desde Backend mediante:

```text
GET /cashbox/:id/balance
```

El Frontend no deberá modificar ni recalcular ese valor.

El cierre no podrá confirmarse si el saldo declarado difiere del saldo total calculado; la diferencia deberá resolverse antes de finalizarlo.

---

# Continuidad de Saldo

Cerrar una caja no significa dejar el saldo en cero.

Ejemplo:

```text
Día 1
Saldo final: $60.000

Día 2
Saldo inicial: $60.000
```

La continuidad del saldo no requiere una operación de transferencia desde Frontend.

---

# Integración con Cash Movements

La caja total se calcula a partir de los movimientos de todas las cuentas financieras registrados mediante:

```text
/cash-movements
```

Los ingresos y egresos modifican el saldo de su cuenta y el total de caja. Las transferencias entre cuentas modifican los saldos individuales, pero no el total de caja.

El Frontend deberá consumir el saldo total calculado por Backend en lugar de reproducir la lógica financiera.

---

# Integración con Rendiciones

El sistema posee un flujo de:

```text
Cierre del cobrador
        ↓
Settlement
        ↓
Validación administrativa
        ↓
Impacto financiero
```

Al validar una rendición, el importe rendido deberá registrarse como ingreso en la cuenta financiera correspondiente y aumentar el total de caja. El movimiento deberá referenciar la rendición y el cierre que lo originaron, y una misma rendición no podrá generar más de un impacto financiero.

---

# Manejo de Errores

El Frontend deberá contemplar como mínimo:

| Código | Situación                                   |
| ------ | ------------------------------------------- |
| 400    | Datos inválidos                             |
| 401    | Usuario no autenticado                      |
| 403    | Usuario sin permisos                        |
| 404    | Caja inexistente                            |
| 409    | Operación incompatible con el estado actual |

---

# Estado

El contrato de caja sigue las reglas de apertura, continuidad de saldo, cierre y rendición definidas en Business Rules.
