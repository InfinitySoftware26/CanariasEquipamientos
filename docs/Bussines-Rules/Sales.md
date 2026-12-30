# Canarias System — Sales Business Rules

# Objetivo

Documentar las reglas de negocio relacionadas al proceso comercial de ventas.

Este documento define los comportamientos, restricciones y validaciones principales del módulo Sales.

---

# Descripción

Una venta representa una solicitud comercial realizada por un vendedor o un administrador para un cliente.

La operación contempla:

- Selección de un plan, una promoción o financiación personalizada.
- Validación administrativa.
- Visita ambiental.
- Coordinación de entrega.
- Generación automática del plan de cuotas.
- Entrega del producto y cobro inicial.
- Cierre administrativo.

---

# Actores Involucrados

| Rol | Responsabilidad |
|------|-----------------|
| SELLER | Registra solicitudes de venta. |
| ADMIN | Registra ventas administrativas, valida información, coordina entregas y realiza el cierre administrativo. |
| COLLECTOR | Aprueba visitas ambientales, realiza la entrega del producto, recibe la documentación requerida y registra el cobro de la primera cuota. |
| MANAGER | Supervisa la operación comercial y administrativa. |

---

# Reglas de Creación

## BR-SALES-001

Toda venta debe estar asociada a un cliente existente.

---

## BR-SALES-002

Toda venta debe definir una modalidad de financiación, que podrá ser:

- Plan de financiación.
- Promoción.
- Financiación personalizada.

La venta no debe combinar simultáneamente modalidades incompatibles.

---

## BR-SALES-003

La venta debe estar asociada a una sociedad válida.

---

## BR-SALES-004

La venta debe tener una zona asignada para su gestión operativa.

---

## BR-SALES-005

La venta podrá ser registrada por un SELLER o por un ADMIN.

Las ventas creadas por un ADMIN seguirán el mismo flujo operativo que una venta registrada por un SELLER.

---

# Validación Administrativa

## BR-SALES-006

Toda venta nueva inicia en estado:

`PENDING_ADMIN_VALIDATION`

---

## BR-SALES-007

La administración deberá validar la información enviada y contactarse con el cliente para confirmar los datos personales, explicar las políticas de financiación y verificar que la operación pueda continuar.

---

## BR-SALES-008

Una venta rechazada administrativamente no podrá continuar el flujo operativo.

---

# Visita Ambiental

## BR-SALES-009

Toda venta aprobada administrativamente requiere una evaluación ambiental.

---

## BR-SALES-010

El resultado de la visita ambiental a cargo del cobrador de la zona asignado determinará si la operación continúa o finaliza.

Al aprobar la visita, el sistema informa al cobrador que Administración coordinará la entrega y el cobro de la primera cuota, y que la misma aparecerá en la hoja de ruta correspondiente.

---

# Entrega

## BR-SALES-011

Una venta aprobada ambientalmente podrá pasar a la etapa de coordinación de entrega.

---

## BR-SALES-012

Al coordinar la entrega, el sistema deberá generar automáticamente el plan completo de cuotas correspondiente a la venta.

---

## BR-SALES-013

Las cuotas generadas deberán encontrarse disponibles para su consulta y cobro antes de la entrega del producto.

---

## BR-SALES-014

La entrega deberá ser registrada por el cobrador asignado.

Durante la entrega deberá:

- Entregar el producto.
- Obtener la firma del contrato.
- Recibir la documentación disponible.
- Cobrar la primera cuota.
- Registrar el resultado de la entrega.

La documentación solicitada durante la entrega comprende:

- Fotocopia del DNI.
- Contrato firmado.
- Comprobante de servicio del domicilio.

Los documentos se registran individualmente. Cada uno es opcional y el sistema debe conservar cuáles fueron recibidos y cuáles no.

El checklist de documentación se completa durante la entrega, desde la hoja de ruta. No se exige durante la aprobación de la visita ambiental.

Cuando corresponda cobrar la primera cuota durante la entrega, debe registrarse su cobro completo. Las cuotas posteriores admiten pagos parciales.

---

## BR-SALES-015

Una vez coordinada la entrega, Administración podrá recoordinarla mientras la venta continúe pendiente de entrega.

La reprogramación reemplaza la fecha de entrega anteriormente coordinada.

La hoja de ruta debe reflejar la nueva fecha, evitando que una misma venta tenga entregas pendientes duplicadas por reprogramaciones anteriores.

---

# Cierre

## BR-SALES-016

La documentación solicitada durante la entrega puede completarse posteriormente cuando la operación lo permita.

La falta de recepción de uno o varios documentos no impide por sí sola el cierre de la venta.

---

## BR-SALES-017

La venta podrá pasar al estado `CLOSED` cuando:

- El producto haya sido entregado.
- El contrato haya sido firmado.
- El primer pago haya sido registrado.
- Administración haya revisado la operación y confirmado su cierre.

La recepción de la fotocopia del DNI y del comprobante de servicio no es un requisito obligatorio para cerrar la venta.

---

## BR-SALES-018

El cierre definitivo de una venta será responsabilidad exclusiva del área Administrativa.

---

## BR-SALES-019

La comisión del vendedor será acreditada únicamente cuando la venta alcance el estado `CLOSED`.

---

## BR-SALES-020

La creación de una venta podrá generar el alta inicial de un nuevo cliente.

El cliente creado quedará asociado a la venta.

---

# Condiciones efectivas

Las condiciones finales de la venta deben determinar:

- Porcentaje de ganancia.
- Cantidad de cuotas.
- Frecuencia de pago.
- Modalidad de financiación utilizada.
- Plan utilizado, cuando corresponda.
- Promoción utilizada, cuando corresponda.
- Tasa de financiación aplicada.

Cuando una promoción está basada en un plan, se usan la cantidad y frecuencia del plan y se aplica el ajuste de la promoción a su tasa. La tasa directa del plan tiene prioridad sobre la tasa de su configuración.

Para una promoción independiente se utilizan sus propias condiciones cuando están definidas.

En una financiación personalizada, la venta puede utilizar una tasa ingresada manualmente o tomar la tasa de una configuración de financiación existente. En este último caso, la configuración funciona únicamente como referencia de la tasa: no implica seleccionar un plan ni una promoción.

La tasa resultante tiene un mínimo de -0.99.

Las tasas e importes siguen sujetos a la precisión de las columnas de base de datos.

---

# Financiación de la venta

Una venta financiada debe utilizar una de las siguientes alternativas:

- **Plan de financiación:** utiliza las condiciones del plan y su tasa propia o la de su configuración asociada.
- **Promoción:** utiliza las condiciones de la promoción o las del plan asociado, aplicando el ajuste correspondiente a la tasa.
- **Financiación personalizada:** permite definir las condiciones de cuotas y frecuencia de la venta, junto con una tasa ingresada manualmente o tomada de una configuración de financiación existente.

La venta no debe seleccionar simultáneamente un plan y una promoción.

La financiación personalizada no debe combinarse con la selección de un plan o una promoción.

Si se recibe una promoción asociada a un plan, las condiciones de financiación se resuelven a partir del plan asociado a esa promoción.

---

# Retiro por falta de pago

El retiro del producto puede producirse como consecuencia de incumplimiento de pago.

La condición definida por la empresa es:

**Dos cuotas consecutivas impagas.**

Cuando se cumple esta condición:

- El sistema debe identificar el incumplimiento.
- Debe generar una notificación interna dirigida a Administración.
- Administración puede gestionar el retiro del producto.
- Una vez registrado el retiro, deben actualizarse los registros correspondientes a la operación y a la deuda, respetando las reglas financieras y de Caja.

El retiro no debe borrar el historial de la venta ni los pagos realizados previamente.

---

# Auditoría

El sistema deberá registrar:

- Vendedor creador.
- Administrador interviniente.
- Cobrador asignado.
- Fecha de coordinación de entrega.
- Fecha de entrega.
- Observaciones.

---

# Estado

Documento vigente Sprint 05.