# Canarias System — Business Rules — Movimientos de Caja

# Objetivo

Definir las reglas de negocio relacionadas al registro de movimientos financieros de las cuentas de cada sociedad.

---

# Descripción General

Un movimiento de caja representa una operación financiera que modifica el saldo de una cuenta.

Los movimientos deberán permitir registrar de forma simple y trazable:

* ingresos;
* egresos;
* transferencias entre cuentas.

Los movimientos constituyen la base para el cálculo de los saldos financieros.

---

# Tipos de Movimiento

| Tipo | Descripción |
|---|---|
| INCOME | Ingreso de dinero |
| EXPENSE | Egreso de dinero |
| TRANSFER | Transferencia entre cuentas |

---

# Reglas Generales

---

## BR-MOVEMENT-001

Todo movimiento deberá pertenecer a una sociedad.

---

## BR-MOVEMENT-002

Todo movimiento deberá estar asociado a una cuenta financiera.

En el caso de una transferencia deberán identificarse la cuenta origen y la cuenta destino.

Las cuentas involucradas en una transferencia deberán pertenecer a la misma sociedad.

---

## BR-MOVEMENT-003

Todo movimiento deberá registrar:

* tipo;
* importe;
* concepto;
* usuario responsable;
* fecha.

---

## BR-MOVEMENT-004

Los importes de los movimientos deberán ser positivos.

El tipo de movimiento determinará si el importe suma o resta del saldo.

---

# Ingresos

---

## BR-MOVEMENT-005

Un movimiento de tipo:

```text
INCOME
```

representa dinero que ingresa a una cuenta.

El importe deberá incrementar el saldo de dicha cuenta.

---

## BR-MOVEMENT-006

Los ingresos provenientes de cobranzas deberán conservar la referencia a la operación que originó el dinero.

Cuando corresponda deberán poder relacionarse con:

* pago;
* rendición;
* cierre del cobrador.

---

## BR-MOVEMENT-007

La aprobación de una rendición no deberá generar más de un ingreso financiero para la misma operación.

El sistema deberá evitar duplicaciones financieras, incluso ante reintentos de la misma operación.

---

# Egresos

---

## BR-MOVEMENT-008

Un movimiento de tipo:

```text
EXPENSE
```

representa dinero que sale de una cuenta.

El importe deberá disminuir el saldo de dicha cuenta.

---

## BR-MOVEMENT-009

Todo egreso deberá registrar un concepto que permita identificar el motivo de la operación.

---

## BR-MOVEMENT-010

Los pagos realizados a proveedores podrán conservar la referencia al pago correspondiente.

Esto permitirá mantener trazabilidad entre la operación administrativa y el movimiento financiero.

---

## BR-MOVEMENT-011

Cuando Administración registre un pago a un proveedor, el sistema deberá generar el movimiento financiero de tipo `EXPENSE` correspondiente.

El movimiento deberá:

* utilizar la cuenta financiera seleccionada al registrar el pago;
* descontar el importe de dicha cuenta;
* conservar la referencia al pago del proveedor.

El pago y su movimiento financiero deberán procesarse como una única operación lógica. Si alguna parte falla, la operación completa deberá revertirse, evitando registros parciales.

Los reintentos de una misma operación no deberán generar pagos ni movimientos financieros duplicados.

---

# Transferencias

---

## BR-MOVEMENT-012

Un movimiento de tipo:

```text
TRANSFER
```

representa el traslado de dinero entre dos cuentas financieras.

---

## BR-MOVEMENT-013

Toda transferencia deberá identificar:

* cuenta origen;
* cuenta destino;
* importe;
* concepto;
* usuario responsable;
* fecha.

---

## BR-MOVEMENT-014

Una transferencia deberá disminuir el saldo de la cuenta origen y aumentar el saldo de la cuenta destino.

---

## BR-MOVEMENT-015

Una transferencia interna no deberá modificar el dinero total disponible de la sociedad.

Solo deberá modificar su distribución entre cuentas.

---

## BR-MOVEMENT-016

El traspaso del saldo de una jornada a la siguiente no deberá registrarse como transferencia.

El saldo inicial de una nueva jornada deberá representar la continuidad del saldo anterior.

---

## BR-MOVEMENT-017

Las transferencias deberán procesarse de forma atómica.

La disminución de saldo de la cuenta origen y el incremento de saldo de la cuenta destino deberán realizarse como parte de una misma operación.

Si alguna de las dos operaciones falla, la transferencia completa deberá revertirse.

Además:

* no se permitirán transferencias entre una cuenta y ella misma;
* ambas cuentas deberán pertenecer a la misma sociedad;
* ambas cuentas deberán encontrarse activas;
* la cuenta origen deberá contar con saldo suficiente;
* una transferencia no deberá generar más de un impacto financiero por operación;
* los reintentos de una misma transferencia no deberán generar movimientos duplicados.

---

# Relación con Cobranzas

---

## BR-MOVEMENT-018

El registro de un pago de cliente representa una cobranza realizada.

El movimiento financiero de la sociedad deberá producirse dentro del flujo de rendición correspondiente, evitando registrar dos veces el mismo dinero.

---

## BR-MOVEMENT-019

Cuando la administración valide una rendición, el sistema deberá generar o confirmar el movimiento financiero correspondiente en la cuenta definida para recibir la cobranza.

El movimiento deberá mantener referencia a la rendición y al cierre que lo originaron.

---

## BR-MOVEMENT-020

El dinero en la calle representa deuda pendiente de cobro correspondiente a financiaciones vigentes de ventas cuyos productos fueron entregados.

Las cuotas pendientes, tanto vencidas como futuras, no representan dinero disponible y no deberán generar movimientos financieros de tipo `INCOME`.

Solamente los pagos efectivamente realizados y procesados mediante el flujo correspondiente de cobranzas y rendiciones podrán generar ingresos financieros.

La cancelación de deuda pendiente por devolución aceptada de un producto tampoco deberá generar movimientos de tipo `INCOME` ni `EXPENSE`, ya que representa la cancelación de una obligación pendiente y no una operación de entrada o salida de dinero.

El dinero en la calle deberá mantenerse como indicador independiente de los saldos de las cuentas financieras.

---

# Saldos

---

## BR-MOVEMENT-021

Los movimientos deberán utilizarse para calcular el saldo de cada cuenta.

La fórmula básica será:

```text
Saldo inicial
+
INCOME
-
EXPENSE
-
TRANSFER saliente
+
TRANSFER entrante
```

El saldo total de caja de la sociedad será la suma de los saldos de todas sus cuentas financieras. Los ingresos y egresos modifican ese total; las transferencias entre cuentas no lo modifican.

---

## BR-MOVEMENT-022

El frontend no deberá calcular ni modificar directamente los saldos financieros.

Los cálculos deberán realizarse en backend.

---

## BR-MOVEMENT-023

Los movimientos financieros confirmados no podrán modificarse ni eliminarse físicamente.

Cuando sea necesario corregir un movimiento registrado incorrectamente, deberá realizarse mediante una operación de reversión o ajuste que conserve la referencia al movimiento original.

La operación de corrección deberá:

* conservar el movimiento original;
* registrar el motivo de la corrección;
* identificar al usuario responsable;
* registrar la fecha de la operación;
* mantener la relación entre el movimiento original y su reversión o ajuste.

Una reversión no deberá permitir que el movimiento original vuelva a generar impacto financiero ni provocar duplicaciones.

---

# Restricciones

* No se permiten movimientos sin sociedad.
* No se permiten importes negativos.
* No se permiten movimientos sin concepto.
* No se permiten transferencias sin cuenta origen.
* No se permiten transferencias sin cuenta destino.
* No se permiten transferencias entre una misma cuenta.
* No se permiten transferencias entre cuentas de distintas sociedades.
* No se permiten transferencias superiores al saldo disponible de la cuenta origen.
* No se permiten movimientos financieros duplicados para una misma operación.
* No se permiten movimientos sobre cuentas inactivas.
* No se permiten ingresos financieros por cuotas pendientes o deudas financiadas que todavía no hayan sido cobradas.
* No se permiten eliminaciones físicas de movimientos.
* No se permiten modificaciones directas de movimientos financieros confirmados.
* No se permiten pagos a proveedores sin el movimiento financiero correspondiente.

---

# Consideraciones Operativas

* Los movimientos representan operaciones reales de dinero.
* Los ingresos aumentan el saldo.
* Los egresos disminuyen el saldo.
* Las transferencias redistribuyen dinero entre cuentas.
* El saldo que permanece de un día al siguiente no genera un movimiento.
* Las cobranzas deberán mantener trazabilidad desde el pago hasta la rendición y su impacto financiero.
* Los movimientos relacionados con proveedores deberán poder identificarse.
* Los pagos a proveedores deberán descontarse de la cuenta financiera seleccionada al registrar la operación.
* Las cuotas pendientes de cobro no deberán considerarse ingresos ni incrementar el saldo disponible.
* La cancelación de deuda por devolución aceptada no deberá generar un movimiento financiero.
* Las cuentas inactivas no podrán utilizarse para registrar nuevos movimientos, pero sus movimientos históricos deberán permanecer disponibles.
* Las correcciones de movimientos deberán conservar el registro original y su trazabilidad.
* La empresa podrá continuar utilizando Excel para controles financieros detallados que no formen parte del alcance inicial.

---

# Consideraciones Técnicas

* Los movimientos deberán almacenarse de forma independiente.
* Los cálculos financieros deberán realizarse en backend.
* Los movimientos deberán ser inmutables una vez confirmados.
* Toda operación deberá conservar trazabilidad.
* Las transferencias deberán procesarse de forma transaccional.
* Las relaciones con pagos, rendiciones y proveedores deberán permitir identificar el origen del movimiento.
* Las operaciones que generen movimientos automáticamente deberán contar con mecanismos de prevención de duplicados.
* La generación del pago y su movimiento financiero deberá garantizar consistencia transaccional.
* Los reintentos de una misma operación deberán identificarse para evitar impactos financieros duplicados.
* Las cuentas deberán validarse según su sociedad y estado antes de permitir nuevas operaciones.
* Las correcciones deberán realizarse mediante operaciones de reversión o ajuste, sin modificar los movimientos originales.
* Las operaciones de reversión deberán mantener una referencia al movimiento original y evitar impactos financieros duplicados.

---

# Riesgos Operativos

* Movimientos duplicados.
* Transferencias incorrectas.
* Egresos sin concepto.
* Ingresos no asociados a su operación de origen.
* Diferencias entre saldo calculado y dinero físico.
* Pagos a proveedores sin impacto en la cuenta financiera correspondiente.
* Uso de cuentas inactivas en nuevas operaciones.
* Registro de deuda pendiente como dinero disponible.
* Correcciones financieras sin trazabilidad.
* Transferencias parcialmente aplicadas.

---

# Auditoría

Registrar:

* usuario;
* fecha;
* sociedad;
* cuenta;
* tipo de movimiento;
* importe;
* concepto;
* cuenta origen;
* cuenta destino;
* operación relacionada;
* observaciones cuando correspondan.

Para las correcciones, reversiones o ajustes también deberá conservarse:

* referencia al movimiento original;
* usuario responsable de la corrección;
* fecha de la operación;
* motivo de la corrección;
* movimiento de reversión o ajuste generado.

Los registros originales deberán permanecer disponibles para consulta y auditoría, incluso cuando hayan sido revertidos.

---

# Consideraciones Futuras

Futuras versiones podrán incorporar:

* clasificación avanzada de gastos;
* categorías financieras;
* gestión detallada de compras;
* automatización de controles actualmente realizados mediante Excel;
* análisis de rentabilidad;
* indicadores financieros avanzados;
* gestión de salarios;
* gestión de comisiones;
* gestión de anticipos;
* gestión de inversiones;
* reportes financieros avanzados.

El sistema mantendrá el modelo de movimientos como base para permitir estas extensiones sin modificar la lógica financiera principal.

---

# Estado

Documento actualizado Sprint 05.

Alcance definido para la primera versión:

* INCOME;
* EXPENSE;
* TRANSFER;
* cuentas financieras;
* saldo calculado;
* transferencias internas;
* impacto de rendiciones validadas;
* trazabilidad de pagos y proveedores;
* selección de cuenta financiera para pagos a proveedores;
* prevención de movimientos financieros duplicados;
* validación de cuentas activas;
* distinción entre dinero disponible y deuda pendiente de cobro;
* trazabilidad de correcciones y reversiones de movimientos.

La gestión financiera detallada que actualmente se realiza mediante Excel continuará fuera del alcance inicial.