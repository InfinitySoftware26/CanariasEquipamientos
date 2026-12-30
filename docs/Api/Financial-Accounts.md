# Cuentas financieras

## Seguridad

Las rutas requieren JWT, rol administrativo y `societyId` del usuario
autenticado. No se acepta una sociedad indicada por el cliente.

Roles de lectura: `ADMIN`, `MANAGER`, `SUPER_ADMIN`.
Creación y activación: `ADMIN`, `SUPER_ADMIN`.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/financial-accounts` | Cuentas y saldos calculados |
| GET | `/financial-accounts/summary` | Cuentas y saldo total calculado por backend |
| POST | `/financial-accounts` | Crear cuenta con saldo cero |
| PATCH | `/financial-accounts/:id` | Activar/desactivar cuenta |

Los filtros opcionales de lectura son `activeOnly=true` y `method`, que devuelve
solo cuentas activas compatibles con el método solicitado.

Tipos permitidos: `cash`, `bank`, `digital`, `fund`.
Los movimientos actualizan el saldo; no existe carga manual de un saldo inicial
al abrir una caja. No se permite desactivar una cuenta con saldo diferente de
cero.

## Integraciones

* Los pagos a proveedores requieren caja abierta y cuenta compatible con el
  medio de pago. Pago, egreso y recibo se registran en una transacción; el
  `idempotencyKey` UUID del request evita pagos duplicados por reintento.
* Validar una rendición requiere seleccionar la cuenta receptora y crea un
  único ingreso financiero.
* Los movimientos manuales requieren cuenta; las transferencias especifican
  origen y destino y no alteran el total de caja.
* El saldo total de la sociedad se calcula en el backend a partir de saldos
  iniciales y movimientos.

## Apertura y cierre de caja

`POST /cashbox` recibe solo `notes` opcional. El saldo inicial se deriva del
cierre anterior, o comienza en cero cuando no hay cierres previos.

`PATCH /cashbox/:id/close` requiere que `closingBalance` coincida con el saldo
calculado. La validación y el cierre se ejecutan bajo transacción para evitar
movimientos concurrentes durante la conciliación.
