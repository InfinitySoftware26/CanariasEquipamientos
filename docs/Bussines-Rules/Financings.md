# Canarias System — Financing Business Rules

# Objetivo

Documentar las reglas de negocio relacionadas con la administración de las modalidades de financiación disponibles en Canarias.

Este documento define cómo se administran las configuraciones, los planes y las promociones, y cómo se utilizan en las ventas.

---

# Descripción

El módulo de financiación permite definir las condiciones económicas y comerciales que pueden utilizarse en las operaciones de venta.

Contempla tres elementos principales:

- **Configuraciones de financiación:** establecen tasas de referencia que pueden aplicarse a todos los productos de una sociedad o a productos específicos.
- **Planes de financiación:** definen la cantidad de cuotas, la frecuencia de pago y la tasa que se utilizará.
- **Promociones:** permiten ofrecer condiciones especiales sobre un plan o establecer una modalidad independiente.

Además, una venta puede utilizar una financiación personalizada sin estar vinculada a un plan ni a una promoción.

---

# Actores Involucrados

| Rol | Responsabilidad |
|------|-----------------|
| ADMIN | Administra las configuraciones, los planes y las promociones de financiación. |
| MANAGER | Supervisa las condiciones comerciales y de financiación de la sociedad. |
| SELLER | Utiliza las alternativas de financiación disponibles al registrar una venta. |

---

# Reglas de Configuración

## BR-FIN-001

Cada configuración de financiación pertenece a una sociedad.

Una sociedad no podrá consultar ni administrar configuraciones pertenecientes a otra sociedad.

---

## BR-FIN-002

Una configuración de financiación establece una tasa de referencia.

La tasa podrá aplicarse a todos los productos de la sociedad o únicamente a los productos asociados a esa configuración.

---

## BR-FIN-003

Las configuraciones podrán activarse o desactivarse según las necesidades comerciales.

Una configuración inactiva no deberá estar disponible para nuevas operaciones que requieran seleccionarla.

---

# Reglas de Planes de Financiación

## BR-FIN-004

Un plan de financiación define las condiciones de pago de una operación:

- cantidad de cuotas;
- frecuencia de pago;
- tasa de financiación.

---

## BR-FIN-005

La tasa de un plan podrá obtenerse de una configuración de financiación existente o establecerse directamente en el propio plan.

Cuando el plan tenga una tasa propia, esta tendrá prioridad y no dependerá de la tasa de una configuración.

Un plan no necesita estar vinculado obligatoriamente a una configuración.

---

## BR-FIN-006

Los planes podrán aplicarse a todos los productos de la sociedad o únicamente a los productos asociados al plan.

---

## BR-FIN-007

Los planes podrán activarse o desactivarse.

Un plan inactivo no deberá estar disponible para nuevas ventas.

---

# Reglas de Promociones

## BR-FIN-008

Una promoción podrá estar vinculada a un plan de financiación o funcionar de manera independiente.

---

## BR-FIN-009

Cuando una promoción esté vinculada a un plan, utilizará las condiciones de pago de ese plan.

La promoción podrá establecer un ajuste sobre la tasa de financiación correspondiente.

---

## BR-FIN-010

Cuando una promoción sea independiente, podrá definir sus propias condiciones de pago y su ajuste de financiación.

---

## BR-FIN-011

El ajuste de una promoción podrá representar un descuento o un recargo sobre la tasa de financiación:

- un ajuste negativo representa un descuento para el cliente;
- un ajuste positivo representa un recargo;
- un ajuste igual a cero no modifica la tasa.

---

## BR-FIN-012

Las promociones independientes podrán aplicarse a todos los productos de la sociedad o a productos específicos.

Las promociones vinculadas a un plan utilizan las condiciones de ese plan.

---

## BR-FIN-013

Las promociones podrán activarse o desactivarse.

Una promoción inactiva no deberá estar disponible para nuevas ventas.

---

# Integración con Ventas

## BR-FIN-014

Una venta podrá utilizar una de las siguientes alternativas:

- plan de financiación;
- promoción;
- financiación personalizada.

Estas alternativas son excluyentes entre sí.

---

## BR-FIN-015

Cuando una venta utilice un plan de financiación, el sistema deberá obtener de él la cantidad de cuotas, la frecuencia de pago y la tasa correspondiente.

La tasa se resolverá utilizando la tasa propia del plan o, cuando corresponda, la configuración asociada.

---

## BR-FIN-016

Cuando una venta utilice una promoción vinculada a un plan, el sistema deberá obtener las condiciones de pago del plan asociado y aplicar el ajuste de la promoción sobre la tasa correspondiente.

---

## BR-FIN-017

Cuando una venta utilice una promoción independiente, el sistema deberá utilizar las condiciones de pago y el ajuste definidos en esa promoción.

---

## BR-FIN-018

Cuando una venta utilice financiación personalizada, podrá establecerse una tasa manual o utilizarse una configuración de financiación existente como referencia.

En ambos casos, la venta conservará su modalidad personalizada y no quedará vinculada a un plan ni a una promoción.

La configuración seleccionada como referencia únicamente proporciona la tasa que se utilizará para calcular la operación.

---

## BR-FIN-019

La tasa de financiación utilizada deberá quedar registrada en el historial de la venta para conservar las condiciones económicas aplicadas al momento de su creación.

Los cambios posteriores en configuraciones, planes o promociones no deberán modificar las condiciones históricas de una venta ya creada.

---

# Validaciones y Condiciones

Las condiciones de financiación deberán respetar las siguientes reglas:

- Las configuraciones, planes y promociones deben pertenecer a la sociedad correspondiente.
- Solo podrán utilizarse alternativas activas en nuevas ventas.
- Los planes deben contar con una tasa propia o utilizar una configuración de financiación.
- Las promociones vinculadas a un plan utilizan las condiciones de pago de ese plan.
- Las promociones independientes deben definir sus propias condiciones de pago.
- La financiación personalizada no requiere un plan ni una promoción.
- Las tasas utilizadas en las ventas deben respetar las validaciones correspondientes a cada modalidad.

---

# Auditoría

El sistema deberá conservar la información necesaria para identificar:

- configuración de financiación utilizada, cuando corresponda;
- plan de financiación utilizado, cuando corresponda;
- promoción aplicada, cuando corresponda;
- tasa de financiación aplicada a la venta;
- condiciones económicas utilizadas al momento de crear la operación.

---

# Estado

Documento vigente.

