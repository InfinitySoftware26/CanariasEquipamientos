# Canarias System — Installments Business Rules

# Objetivo

Documentar las reglas de negocio relacionadas con la generación, administración y seguimiento de las cuotas asociadas a una venta.

Este documento define el comportamiento esperado del módulo Installments, responsable de representar la deuda generada por una venta financiada.

---

# Descripción

Una cuota representa una obligación de pago asociada a una venta aprobada.

El módulo Installments administra el plan de financiación de cada venta y constituye la fuente oficial de información para los procesos de cobranza.

Las cuotas representan deuda pendiente.

No representan pagos realizados.

---

# Creación de Cuotas

## BR-INSTALLMENT-001

Las cuotas no se generan al momento de crear una venta.

---

## BR-INSTALLMENT-002

La generación automática del plan de cuotas ocurre cuando la Administración coordina la entrega de una venta aprobada ambientalmente.

En ese momento el sistema genera automáticamente todas las cuotas correspondientes a la venta, permitiendo que la primera cuota pueda ser cobrada durante el proceso de entrega.

Flujo:

Venta creada

↓

Validación administrativa

↓

Visita ambiental

↓

Aprobación administrativa

↓

Coordinación de entrega

↓

Generación automática del plan de cuotas

↓

Entrega del producto

↓

Cobro de la primera cuota

↓

Cierre administrativo

---

## BR-INSTALLMENT-003

La generación del plan de cuotas deberá ejecutarse una única vez por venta.

Una venta no podrá generar múltiples planes de cuotas.

---

# Relación con Venta

## BR-INSTALLMENT-004

Toda cuota pertenece obligatoriamente a una única venta.

Una venta podrá poseer múltiples cuotas.

La cantidad dependerá de la configuración financiera utilizada.

---

# Estados

## BR-INSTALLMENT-005

Cada cuota deberá mantener un estado operativo.

Estados soportados:

- PENDING
- PARTIAL
- PAID
- OVERDUE
- CANCELLED

---

## BR-INSTALLMENT-006

El estado de una cuota únicamente podrá modificarse mediante procesos autorizados del sistema.

No se permitirá modificar manualmente una cuota desde la base de datos o mediante procesos externos.

---

# Cobranza

## BR-INSTALLMENT-007

Las cuotas serán utilizadas como fuente oficial para los procesos de cobranza.

El sistema deberá permitir consultar:

- cuotas pendientes;
- cuotas parcialmente abonadas;
- cuotas vencidas;
- cuotas canceladas;
- historial de pagos asociados.

---

## BR-INSTALLMENT-008

Una cuota podrá recibir uno o varios pagos hasta completar su importe.

Su estado será actualizado automáticamente según el saldo pendiente.

---

# Restricciones

## BR-INSTALLMENT-009

No podrán existir cuotas asociadas a ventas rechazadas.

---

## BR-INSTALLMENT-010

Una cuota no podrá eliminarse una vez generada.

En caso de cancelación de la venta deberán utilizarse los procesos definidos por el negocio.

---

## BR-INSTALLMENT-011

La cuota 1 nunca genera mora.

Corresponde a la cuota que se cobra en el momento de la entrega del producto, por lo que no existe retraso posible.

- No se calcula interés moratorio sobre la cuota 1, sin importar su fecha de vencimiento.
- La cuota 1 no pasa a estado vencido (OVERDUE) por fecha.
- No se permite ajustar manualmente la mora de la cuota 1.
- El total a cobrar de la cuota 1 es siempre igual a su saldo pendiente.
- En la hoja de ruta, la cuota 1 debe cobrarse completa en la entrega (no se admiten pagos parciales).

---

## BR-INSTALLMENT-012

Al regenerar el plan de cuotas (coordinación o recoordinación de entrega, validación o entrega), las cuotas existentes se actualizan en el lugar y conservan su identificador (`installmentId`) por número de cuota.

- Solo se eliminan las cuotas sobrantes si la cantidad de cuotas del plan disminuyó.
- Esto evita que los ítems de hoja de ruta queden apuntando a cuotas inexistentes (importes y total a cobrar en null).

---

## BR-INSTALLMENT-013

La mora y el estado vencido (OVERDUE) solo se persisten con la fecha real del día.

- Una hoja de ruta con fecha futura calcula y muestra con la fecha de hoy; no vence cuotas ni acumula mora anticipada.
- Una cuota vence recién el día posterior a su fecha de vencimiento.

---

## BR-INSTALLMENT-014 — Reestructuración por incumplimiento

Cuando un cliente acumule dos cuotas consecutivas impagas,
el sistema deberá identificar la situación y habilitar
la evaluación administrativa de la deuda.

Las alternativas de resolución serán:

- Gestionar el recupero físico del producto.
- Autorizar una reestructuración del plan de cuotas.

Ambas alternativas deberán quedar registradas y auditadas.

La reestructuración no podrá eliminar pagos anteriores
ni modificar el historial financiero de la venta.

Las cuotas originales deberán conservar su trazabilidad.

La generación de un nuevo cronograma deberá mantener
la relación con la venta original y permitir consultar
las condiciones anteriores y las nuevas condiciones.

La reestructuración no deberá ejecutarse automáticamente
por el simple hecho de detectar dos cuotas impagas.

---

# Auditoría

El sistema deberá registrar:

- venta origen;
- cliente asociado;
- fecha de generación;
- usuario o proceso generador;
- estado;
- cambios realizados.

---

# Alcance Actual

Sprint 03

Incluye:

- generación automática del plan de cuotas;
- relación venta-cuota;
- estados básicos;
- actualización automática del estado luego de cada pago;
- integración con el módulo Payments;
- preparación para futuras cobranzas.

Fuera de alcance:

- intereses;
- refinanciaciones;
- planes especiales;
- recálculo de cuotas;
- punitorios;
- descuentos financieros.

---

# Estado

Documento vigente Sprint 03.