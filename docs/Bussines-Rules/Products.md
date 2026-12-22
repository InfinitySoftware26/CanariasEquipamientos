# Canarias System — Products Business Rules

# Objetivo

Documentar las reglas de negocio relacionadas a los productos, su disponibilidad comercial, su relación con proveedores, su participación en planes y promociones, el control de stock y la información que debe estar disponible en el detalle del producto.

---

# Descripción

Un producto representa un artículo comercializable dentro del sistema.

Los productos pueden ser utilizados en operaciones de venta y deben conservar su información histórica aunque posteriormente sean desactivados o discontinuados.

Cada producto pertenece a una sociedad y puede estar asociado a un proveedor. También puede formar parte de uno o más planes o promociones, de acuerdo con las relaciones configuradas en los módulos correspondientes.

---

# Reglas de Producto

## BR-PRODUCT-001

Todo producto debe tener:

* nombre;
* marca;
* modelo;
* precio;
* category;
* estado (`status`);
* proveedor;
* cantidad disponible (stock);
* descripción;
* indicador de producto devuelto (`isReturned`).

## BR-PRODUCT-002

Un producto debe encontrarse en estado `ACTIVE` para poder ser seleccionado en una nueva venta o incorporado a nuevas configuraciones comerciales, planes o promociones.

La incorporación de un producto a un plan o promoción debe respetar además las reglas propias del módulo de financiación y la configuración correspondiente.

## BR-PRODUCT-003

Los productos `INACTIVE` no deben aparecer como productos disponibles para nuevas operaciones comerciales ni para nuevas incorporaciones a planes o promociones.

## BR-PRODUCT-004

La desactivación de un producto no elimina información histórica.

## BR-PRODUCT-005

Los productos pertenecen al contexto de una sociedad.

Las consultas y operaciones deben respetar la sociedad activa del usuario.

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
* no modifica por sí sola la existencia del producto dentro del catálogo;
* permite que el producto continúe apareciendo en el listado, diferenciado;
* permite que el producto pueda seleccionarse posteriormente dentro del plan comercial correspondiente, respetando las reglas del módulo;
* no implica automáticamente un ingreso de stock.

Cualquier modificación de stock debe realizarse mediante el flujo de stock correspondiente.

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

Cada producto debe mantener un precio vigente.

El precio puede modificarse individualmente.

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
* debe registrarse el precio unitario utilizado;
* debe registrarse el subtotal.

## BR-PRODUCT-013

El historial de ventas debe conservarse aunque el producto posteriormente pase a `INACTIVE` o `DISCONTINUED`.

## BR-PRODUCT-014

La información histórica de `SALE_PRODUCTS` debe conservarse aunque posteriormente se modifique:

* precio actual;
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

Si el producto no tiene un proveedor asociado, la interfaz debe mostrar un estado explícito, por ejemplo:

```text
Sin proveedor asignado
```

La asociación debe respetar la sociedad del producto y las reglas de integridad correspondientes.

---

# Stock

## BR-PRODUCT-024

El detalle de cada producto debe mostrar su cantidad disponible de stock.

La cantidad debe ser la informada por Backend y corresponder al producto dentro de su sociedad.

El Frontend no debe calcular ni mantener una cantidad independiente.

## BR-PRODUCT-025

La cantidad de stock debe actualizarse mediante los procesos y movimientos de stock válidos del sistema.

Las operaciones que impacten en la existencia deben conservar la trazabilidad definida por el módulo de Stock.

La marca `isReturned` no debe modificar automáticamente la cantidad disponible.

El ingreso de una unidad devuelta al stock debe realizarse mediante el proceso de stock que corresponda.

## BR-PRODUCT-026

Cuando la cantidad disponible de un producto llegue a **3 unidades o menos**, el sistema debe generar una alerta interna dirigida a la administración de la sociedad correspondiente.

La alerta debe identificar, como mínimo:

* producto;
* cantidad disponible;
* sociedad a la que pertenece el producto.

El umbral inicial es de 3 unidades.

La alerta aplica a productos cuyo stock esté sujeto al control definido por el módulo de Stock.

## BR-PRODUCT-027

La alerta de stock bajo debe utilizar el sistema de notificaciones internas que ya existe en Canarias, el mismo mecanismo general utilizado para otras alertas administrativas, como las relacionadas con la aprobación de ventas.

No debe implementarse un sistema de alertas paralelo ni generar notificaciones desde el Frontend.

## BR-PRODUCT-028

El sistema debe evitar generar repetidamente la misma alerta mientras el producto permanezca en condición de stock bajo.

Cuando la cantidad vuelva a superar las 3 unidades, la condición de alerta podrá considerarse resuelta.

Si posteriormente la cantidad vuelve a llegar a 3 unidades o menos, el sistema debe poder generar una nueva alerta.

## BR-PRODUCT-029

Las alertas de stock deben respetar el aislamiento por sociedad y dirigirse únicamente a los usuarios administrativos autorizados de la sociedad correspondiente.

La alerta informa una condición de stock bajo.

No implica por sí sola bloquear una venta, reservar unidades ni modificar la cantidad disponible.

Las validaciones de disponibilidad deben respetar las reglas operativas del módulo de Stock y de cada operación comercial.

---

# Detalle y operaciones del módulo

## BR-PRODUCT-030

Desde el módulo de Productos, el Frontend debe permitir las operaciones habituales del módulo:

* agregar productos;
* editar productos;
* consultar el listado de productos;
* acceder al detalle individual de cada producto.

Estas operaciones deben respetar los permisos definidos para cada rol y las validaciones realizadas por Backend.

## BR-PRODUCT-031

El detalle del producto debe reunir la información necesaria para conocer su situación actual y sus relaciones dentro del sistema.

Como mínimo debe permitir consultar:

* datos generales del producto;
* precio vigente;
* estado;
* condición de producto devuelto;
* proveedor asociado, mostrando su nombre cuando exista;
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
* precio vigente;
* estado (`ACTIVE`, `INACTIVE` o `DISCONTINUED`);
* condición de producto devuelto (`isReturned`);
* nombre del proveedor, cuando exista;
* cantidad disponible de stock;
* planes y promociones asociados, indicando su nombre y tipo de asociación.

## BR-PRODUCT-033

El reporte debe reflejar la información disponible al momento de generarlo.

No debe alterar el producto ni sus relaciones.

La opción de impresión debe utilizar el mecanismo de reportes existente en Canarias y respetar los permisos de acceso al producto.

No se debe implementar un sistema de reportes independiente para Productos.

## BR-PRODUCT-034

Si un producto no tiene proveedor, stock controlado o asociaciones con planes/promociones, el reporte debe indicar esa situación de forma clara, sin inventar datos ni omitirla de manera que pueda interpretarse como un error.

---

# Eliminación

## BR-PRODUCT-018

Los productos no deben eliminarse físicamente.

La eliminación operativa se realiza mediante desactivación, conservando la información histórica y las relaciones que deban mantenerse.

El estado `DISCONTINUED` también conserva el registro y su historial; no representa una eliminación física.

---

# Integración con Ventas

## BR-PRODUCT-019

La información histórica de una venta debe conservar el precio aplicado al momento de la operación.

Un cambio posterior del precio del producto no debe modificar una venta existente.

---

# Estado

Documento actualizado para incorporar:

* estados `ACTIVE`, `INACTIVE` y `DISCONTINUED`;
* inicialización de `isReturned = false`;
* visualización del proveedor asociado;
* visualización de planes y promociones asociados en el detalle;
* cantidad de stock en el detalle;
* alerta interna a administración cuando el stock sea de 3 unidades o menos;
* opción de generar e imprimir el reporte individual del producto;
* operaciones de alta, edición, listado y detalle desde el Frontend.

Backend parcialmente desarrollado.