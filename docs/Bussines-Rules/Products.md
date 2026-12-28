# Canarias System — Products Business Rules

## Objetivo

Documentar las reglas de negocio relacionadas a los productos, su disponibilidad comercial, su relación con proveedores, su participación en planes y promociones, el control de stock y la información que debe estar disponible en el detalle del producto.

## Descripción

Un producto representa un artículo comercializable dentro del sistema.

Los productos pueden ser utilizados en operaciones de venta y deben conservar su información histórica aunque posteriormente sean desactivados o discontinuados.

Cada producto pertenece a una sociedad y puede estar asociado a un proveedor. También puede formar parte de uno o más planes o promociones, de acuerdo con las relaciones configuradas en los módulos correspondientes.

El stock se administra mediante el módulo de Stock. Desde el módulo de Productos se debe poder consultar la cantidad disponible correspondiente a cada producto y sociedad.

---

# Reglas de Producto

## BR-PRODUCT-001

Todo producto debe tener:

* nombre;
* marca;
* modelo;
* precio de venta (`price`);
* categoría;
* estado (`status`);
* proveedor opcional;
* descripción;
* indicador de producto devuelto (`isReturned`).

La cantidad disponible de stock no constituye un atributo propio del producto. Se administra de manera independiente mediante el módulo de Stock.

El precio de venta (`price`) debe diferenciarse del costo de compra (`costPrice`). El primero representa el precio al que se comercializa el producto y el segundo el costo que tuvo para la empresa adquirirlo.

## BR-PRODUCT-002

Un producto debe encontrarse en estado `ACTIVE` para poder ser seleccionado en una nueva venta o incorporado a nuevas configuraciones comerciales, planes o promociones.

La incorporación de un producto a un plan o promoción debe respetar además las reglas propias del módulo de financiación y la configuración correspondiente.

## BR-PRODUCT-003

Los productos `INACTIVE` no deben aparecer como productos disponibles para nuevas operaciones comerciales ni para nuevas incorporaciones a planes o promociones.

## BR-PRODUCT-004

La desactivación de un producto no elimina información histórica.

## BR-PRODUCT-005

Los productos pertenecen al contexto de una sociedad.

Las consultas y operaciones deben respetar la sociedad del usuario autenticado (`societyId`).

---

# Estados del Producto

El campo `status` admite los siguientes valores:

## ACTIVE

Producto disponible para nuevas operaciones comerciales.

## INACTIVE

Producto deshabilitado para nuevas operaciones.

La información histórica debe conservarse.

## DISCONTINUED

Producto discontinuado.

No debe estar disponible para nuevas ventas ni para nuevas incorporaciones a planes o promociones.

La información histórica debe conservarse y el producto debe poder consultarse en los contextos históricos y administrativos correspondientes.

La diferencia entre `INACTIVE` y `DISCONTINUED` es de clasificación operativa: `INACTIVE` representa una desactivación, mientras que `DISCONTINUED` identifica que el producto dejó de comercializarse.

Ninguno de los dos estados implica eliminación física.

---

# Producto Devuelto

## BR-PRODUCT-006

El sistema debe permitir identificar un producto como producto devuelto mediante una propiedad específica denominada `isReturned`.

Al crear un producto, `isReturned` debe inicializarse en `false`.

La identificación de producto devuelto:

* no debe crear automáticamente una relación con `Plan/Promotion`;
* no modifica por sí sola el estado operativo del producto;
* permite que el producto continúe apareciendo en el listado, diferenciado;
* no implica que el producto vuelva automáticamente al stock;
* permite que Administración evalúe si el producto se encuentra en condiciones de volver a comercializarse.

Cuando Administración determine que el producto devuelto puede volver a comercializarse, debe existir la opción de registrar su reingreso al stock mediante el movimiento de ingreso correspondiente.

Si el producto no se encuentra en condiciones de comercialización, no debe incrementar las existencias disponibles.

## BR-PRODUCT-007

El producto devuelto debe conservar la misma identidad de producto dentro del sistema.

La marca de producto devuelto no debe crear un producto independiente.

## BR-PRODUCT-008

La condición de producto devuelto es independiente del estado operativo del producto.

Por lo tanto, un producto puede encontrarse, por ejemplo, como:

```text
status = ACTIVE
isReturned = true
```

La propiedad utilizada para identificar el producto devuelto no reemplaza al estado del producto.

## BR-PRODUCT-009

El Frontend podrá diferenciar visualmente los productos devueltos para facilitar su identificación al usuario administrativo.

---

# Precio

## BR-PRODUCT-010

Cada producto debe mantener un precio de venta vigente mediante la propiedad `price`.

El costo de compra se identifica mediante `costPrice` y no debe confundirse con el precio de venta.

El precio de venta puede modificarse individualmente.

## BR-PRODUCT-011

El precio utilizado en una venta debe conservarse dentro de la operación histórica de venta.

La entidad `SALE_PRODUCTS` actualmente conserva:

* `unitPrice`
* `quantity`
* `subtotal`

Por lo tanto, una modificación posterior del precio del producto no debe modificar el precio histórico de una venta existente.

---

# Ventas

## BR-PRODUCT-012

Cuando un producto participa en una venta:

* debe existir el producto;
* debe encontrarse disponible para la operación;
* debe registrarse la cantidad;
* debe registrarse el precio unitario de venta utilizado (`price`);
* debe registrarse el subtotal.

Cuando la venta corresponda a un plan o promoción, los productos y cantidades deben obtenerse de la composición correspondiente.

La falta de stock físico no debe impedir confirmar una venta.

## BR-PRODUCT-013

El historial de ventas debe conservarse aunque el producto posteriormente pase a `INACTIVE` o `DISCONTINUED`.

## BR-PRODUCT-014

La información histórica de `SALE_PRODUCTS` debe conservarse aunque posteriormente se modifique:

* precio de venta actual;
* costo de compra;
* estado;
* condición de producto devuelto;
* información comercial no histórica del producto.

---

# Productos Más Vendidos

## BR-PRODUCT-015

El sistema deberá permitir obtener un índice de ventas por producto.

El índice deberá utilizar la información histórica registrada en `SALE_PRODUCTS`.

Como mínimo deberá poder determinar la cantidad total de unidades vendidas por producto.

---

# Financiación, Planes y Promociones

## BR-PRODUCT-016

La financiación no se almacena directamente como una propiedad del producto.

La relación con financiación se gestiona mediante las configuraciones, planes y promociones correspondientes.

## BR-PRODUCT-017

Un producto puede participar en configuraciones específicas de financiación mediante las relaciones correspondientes.

Las reglas completas de financiación se encuentran documentadas en:

```text
docs/Bussines-Rules/Financings.md
```

## BR-PRODUCT-020

El detalle de un producto debe mostrar si el producto se encuentra asociado a uno o más planes o promociones.

Cuando existan asociaciones, debe identificarse como mínimo:

* tipo de asociación (plan o promoción);
* nombre del plan o promoción correspondiente.

Si el producto no participa en ningún plan ni promoción, el detalle debe indicarlo de forma clara.

La información debe obtenerse de las relaciones existentes entre productos, planes y promociones.

No se deben crear relaciones nuevas ni inferir asociaciones a partir de otros datos.

## BR-PRODUCT-021

La visualización de planes y promociones asociados es informativa.

Desde el detalle del producto se debe poder identificar en qué propuestas comerciales participa, sin que esto implique modificar la configuración del plan o promoción desde el módulo de Productos.

Las acciones de alta, modificación o baja de las asociaciones deben respetar las responsabilidades y permisos definidos para los módulos correspondientes.

## BR-PRODUCT-022

El detalle debe conservar la información de las asociaciones históricas que corresponda mostrar, aunque el producto o el plan/promoción deje de estar disponible para nuevas operaciones.

El estado actual de cada elemento debe distinguirse para evitar presentar una asociación histórica como una opción comercial vigente.

---

# Proveedor

## BR-PRODUCT-023

Cada producto podrá tener asociado un proveedor.

En el listado y en el detalle del producto debe mostrarse el nombre del proveedor asociado cuando exista.

El nombre del proveedor es informativo: no se requiere que sea clickeable ni que navegue al detalle del proveedor.

La asociación de un proveedor no modifica la cantidad de stock del producto.

Un producto podrá asociarse a un proveedor activo. Si el proveedor posteriormente pasa a inactivo, debe conservarse la asociación histórica, pero no podrá seleccionarse para nuevas asociaciones.

---

# Stock

## BR-PRODUCT-024

El detalle de cada producto debe mostrar su cantidad disponible de stock.

La cantidad debe ser informada por Backend y corresponder al producto dentro de su sociedad.

El Frontend no debe calcular ni mantener una cantidad independiente.

El stock se administra mediante el módulo de Stock y no como un campo editable directamente desde el producto.

## BR-PRODUCT-025

La cantidad de stock debe actualizarse mediante los procesos y movimientos válidos del sistema.

Las operaciones que impacten en la existencia deben conservar la trazabilidad definida por el módulo de Stock.

La marca `isReturned` no debe modificar automáticamente la cantidad disponible.

Cuando un producto sea devuelto por retiro al cliente, su reingreso al stock debe ser una decisión administrativa. Si se determina que está en condiciones de volver a comercializarse, se debe registrar el correspondiente movimiento de ingreso.

La falta de stock físico no debe bloquear la confirmación de una venta. Las necesidades de abastecimiento se generan según las reglas definidas en el módulo de Stock.

---

# Detalle y operaciones del módulo

## BR-PRODUCT-030

Desde el módulo de Productos, el Frontend debe permitir las operaciones habituales del módulo:

* agregar productos;
* editar productos;
* buscar productos;
* consultar el listado de productos;
* acceder al detalle individual de cada producto.

Estas operaciones deben respetar los permisos definidos para cada rol y las validaciones realizadas por Backend.

## BR-PRODUCT-031

El detalle del producto debe reunir la información necesaria para conocer su situación actual y sus relaciones dentro del sistema.

Como mínimo debe permitir consultar:

* datos generales del producto;
* precio de venta vigente (`price`);
* estado;
* condición de producto devuelto;
* proveedor asociado, mostrando su nombre;
* cantidad disponible de stock;
* planes y promociones en los que participa;
* acceso a la opción de generar/imprimir el reporte del producto.

La información debe obtenerse de Backend y respetar el aislamiento por sociedad.

---

# Reportes

## BR-PRODUCT-032

Desde el detalle de cada producto debe existir una opción para generar e imprimir un reporte individual del producto.

El reporte debe presentar la información del producto de manera clara y apta para impresión.

Como mínimo debe incluir:

* datos generales: nombre, marca, modelo, categoría y descripción;
* precio de venta vigente (`price`);
* estado (`ACTIVE`, `INACTIVE` o `DISCONTINUED`);
* condición de producto devuelto (`isReturned`);
* nombre del proveedor;
* cantidad disponible de stock;
* planes y promociones asociados, indicando su nombre y tipo de asociación.

El costo de compra (`costPrice`) es un dato diferente del precio de venta y solo debe mostrarse en los contextos administrativos autorizados.

## BR-PRODUCT-033

El reporte debe reflejar la información disponible al momento de generarlo.

No debe alterar el producto ni sus relaciones.

La opción de impresión debe utilizar el mecanismo de reportes existente en Canarias y respetar los permisos de acceso al producto.

No se debe implementar un sistema de reportes independiente para Productos.

## BR-PRODUCT-034

Si un producto no tiene proveedor o asociaciones con planes/promociones, el reporte debe indicar esa situación de forma clara, sin inventar datos ni omitirla de manera que pueda interpretarse como un error.

La cantidad de stock debe mostrarse según la información disponible para el producto y su sociedad.

---

# Eliminación

## BR-PRODUCT-018

Los productos no deben eliminarse físicamente.

La eliminación operativa se realiza mediante desactivación, conservando la información histórica y las relaciones que deban mantenerse.

El estado `DISCONTINUED` también conserva el registro y su historial; no representa una eliminación física.

---

# Integración con Ventas

## BR-PRODUCT-019

La información histórica de una venta debe conservar el precio de venta aplicado al momento de la operación.

Un cambio posterior del precio del producto no debe modificar una venta existente.

### Descuento de stock por ventas de planes y promociones

Cuando un producto se encuentre incluido en un plan de financiación o promoción, su stock deberá descontarse al momento de realizar y confirmar la entrega del producto al cliente.

Reglas de funcionamiento:

- La creación o aprobación de una venta no debe descontar stock por sí sola.
- La venta aprobada genera necesidades de abastecimiento según la composición del plan o promoción.
- El descuento se realiza cuando se confirma la entrega efectiva del producto.
- Se debe descontar la cantidad de unidades entregadas.
- El descuento debe aplicarse una sola vez por cada entrega, evitando duplicaciones ante reintentos o actualizaciones de la operación.
- Si la venta se cancela antes de la entrega, no debe producirse ningún descuento de stock.
- El movimiento de stock debe quedar asociado a la venta correspondiente para mantener la trazabilidad.

Esta regla aplica tanto a productos vendidos mediante planes de financiación como a productos incluidos en promociones.

**Importante:** el stock debe reflejar las unidades que efectivamente salieron del inventario, no las ventas registradas que todavía no fueron entregadas.

No se permiten entregas parciales: el producto se entrega completo o no se entrega.

---

# Estado

Documento actualizado para incorporar:

* estados `ACTIVE`, `INACTIVE` y `DISCONTINUED`;
* inicialización de `isReturned = false`;
* distinción entre precio de venta (`price`) y costo de compra (`costPrice`);
* visualización del proveedor asociado;
* visualización de planes y promociones asociados en el detalle;
* consulta de la cantidad de stock desde el módulo de Productos;
* administración del inventario mediante el módulo de Stock;
* ingreso de stock de productos devueltos únicamente mediante decisión y registro administrativo;
* eliminación de alertas automáticas de stock bajo;
* opción de generar e imprimir el reporte individual del producto;
* operaciones de alta, edición, listado y detalle desde el Frontend;
* descuento de stock al confirmar la entrega efectiva;
* generación de necesidades de abastecimiento a partir de la composición de planes y promociones.

Backend parcialmente desarrollado.