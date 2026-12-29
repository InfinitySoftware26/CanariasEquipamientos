# Canarias System — Business Rules — Stock

# Objetivo

Definir las reglas de negocio relacionadas con el abastecimiento, las compras y el control del inventario físico de productos.

---

# Descripción General

Todas las sociedades operan bajo la modalidad de compra post-venta.

El sistema deberá permitir:

- Registrar las necesidades de abastecimiento generadas por las ventas aprobadas.
- Agrupar esas necesidades para que Administración pueda preparar pedidos de compra.
- Registrar las compras realizadas y la recepción física de productos.
- Controlar las unidades disponibles en inventario.
- Registrar los ingresos, egresos y ajustes de stock con trazabilidad.

Se deben distinguir tres conceptos:

- **Ventas pendientes de abastecimiento:** productos y cantidades que Canarias necesita comprar como consecuencia de las ventas realizadas.
- **Pedidos de compra:** productos y cantidades que Administración decide adquirir a los proveedores.
- **Inventario físico / Stock:** productos que fueron recibidos físicamente y todavía no fueron entregados.

Las necesidades de abastecimiento y los pedidos de compra son registros diferentes. Administración puede decidir comprar una cantidad distinta de la necesidad original, por ejemplo, si dispone de productos recuperados aptos para la reventa.

---

# Estado y Condición de los Productos

Los productos tienen dos propiedades independientes:

**Estado del producto:**

- **ACTIVE:** producto activo y habilitado para las operaciones comerciales correspondientes.
- **INACTIVE:** producto inactivo y no disponible para nuevas operaciones comerciales.

**Condición de usado:**

El producto puede estar identificado como usado mediante una propiedad independiente de su estado.

La condición de usado no constituye un estado ni un tipo de producto.

Un producto puede estar activo o inactivo independientemente de que sea usado o no.

---

# Reglas Generales

---

## BR-STOCK-001

Todo producto debe pertenecer a una sociedad.

---

## BR-STOCK-002

Los productos pueden venderse incluso sin stock físico inmediato.

La falta de stock no debe impedir confirmar una venta.

---

## BR-STOCK-003

Todas las sociedades operan bajo la modalidad de compra post-venta.

Las ventas aprobadas generan necesidades de abastecimiento.

---

## BR-STOCK-004 — Origen de los productos para abastecimiento

Los productos que generan necesidades de abastecimiento se obtienen de la composición del plan o promoción asociado a la venta.

El sistema debe identificar los productos incluidos y sus respectivas cantidades.

Cuando la venta corresponda a un producto individual, se toma el producto y la cantidad registrados en esa operación.

---

## BR-STOCK-005 — Registro de necesidades de abastecimiento

Las necesidades de abastecimiento se generan cuando la venta alcanza el estado operativo aprobado para su entrega (`PENDING_DELIVERY`).

Cada necesidad debe conservar su relación con la venta que la originó.

Una misma venta no debe generar necesidades duplicadas.

Si una venta se cancela o deja de estar aprobada antes de su entrega, el sistema debe actualizar o cancelar las necesidades pendientes correspondientes.

---

## BR-STOCK-006 — Productos recuperados

Los productos recuperados no deben volver automáticamente al inventario.

Administración debe evaluar cada producto y decidir si se encuentra en condiciones de volver a comercializarse.

Si se autoriza su reutilización, el ingreso al inventario debe registrarse mediante un movimiento de entrada.

---

# Control de Stock

---

## BR-STOCK-007 — Registro de movimientos

El sistema debe registrar los movimientos físicos de stock:

- Ingresos por recepción de compras.
- Egresos por entregas de productos.
- Ingresos por productos recuperados autorizados para reventa.
- Ajustes manuales de inventario.

Cada movimiento debe conservar su trazabilidad.

---

## BR-STOCK-008 — Entrega de productos

La entrega de un producto debe descontar automáticamente la cantidad correspondiente del stock físico.

El descuento se realiza cuando la entrega queda registrada como completada.

No se permiten entregas parciales: el producto se entrega completo o no se entrega.

El mismo evento de entrega no debe generar más de un descuento de stock.

---

## BR-STOCK-009 — Recepción de compras

La recepción física de productos comprados debe incrementar el stock disponible.

El incremento se registra cuando los productos son efectivamente recibidos.

La generación de un pedido de compra, por sí sola, no modifica el stock.

---

## BR-STOCK-010 — Trazabilidad de movimientos

Todos los movimientos de stock deben conservar:

- Producto.
- Sociedad.
- Tipo de movimiento.
- Cantidad.
- Usuario responsable.
- Fecha y hora.
- Referencia de origen, cuando corresponda.
- Observaciones, cuando sean necesarias.

Los movimientos registrados deben conservarse como historial.

---

## BR-STOCK-011 — Stock no negativo

El stock disponible de un producto nunca puede quedar en un valor negativo.

Antes de registrar un egreso o ajuste que reduzca el inventario, el sistema debe verificar que exista cantidad suficiente.

Si la operación provoca que el stock quede por debajo de cero, debe rechazarse.

---

# Abastecimiento y Compras

---

## BR-STOCK-012 — Gestión de necesidades de abastecimiento

El sistema debe mantener una lista acumulativa de ventas pendientes de abastecimiento.

Administración debe poder consultar las cantidades necesarias por producto y sociedad.

La lista debe permitir organizar las necesidades para preparar compras periódicas, por ejemplo, semanales.

Al asignar necesidades a un pedido de compra, estas dejan de figurar como pendientes de abastecimiento, pero deben conservarse en el historial.

No se deben eliminar las necesidades para reiniciar la lista.

---

## BR-STOCK-013 — Generación de pedidos de compra

Administración decide qué productos y cantidades comprar a partir de las necesidades de abastecimiento.

La cantidad solicitada puede ser diferente de la cantidad pendiente de abastecimiento.

Por ejemplo, si existen 10 unidades pendientes de compra y Administración dispone de 1 producto recuperado apto para reventa, puede decidir comprar solamente 9 unidades.

El pedido de compra debe conservar su relación con las necesidades que está atendiendo.

---

## BR-STOCK-014 — Asociación de proveedores

Los productos podrán asociarse a proveedores.

La asociación de un producto con un proveedor no modifica su stock.

El cambio de proveedor tampoco debe generar movimientos de inventario.

La recepción de productos comprados debe registrarse independientemente de la asociación del proveedor.

---

# Restricciones

- No se permiten productos sin sociedad.
- No se permiten movimientos de stock sin trazabilidad.
- No se permite que el stock disponible quede negativo.
- No se permite descontar stock por el simple hecho de registrar una venta.
- No se permite incrementar stock por la generación de un pedido de compra.
- No se permiten entregas parciales de productos.
- No se deben generar necesidades de abastecimiento duplicadas para una misma operación.
- Los productos recuperados no deben ingresar automáticamente al inventario.
- No se deben eliminar físicamente los movimientos ni el historial de abastecimiento.

---

# Consideraciones Operativas

- Las necesidades de abastecimiento se generan a partir de las ventas aprobadas.
- Administración organiza las necesidades y decide qué productos comprar.
- Las compras pueden organizarse semanalmente.
- Las entregas suelen concentrarse los sábados y lunes.
- Los cobradores participan en el proceso de entrega.
- La recepción de productos comprados incrementa el inventario físico.
- Los productos recuperados requieren evaluación y autorización de Administración antes de volver al inventario.
- La cancelación de una deuda por recupero de producto y el eventual reingreso físico del producto son operaciones independientes.

---

# Consideraciones Técnicas

- El stock físico debe almacenarse de forma independiente de los datos generales del producto.
- Los movimientos de stock deben almacenarse en una tabla independiente.
- Las necesidades de abastecimiento deben conservar su relación con las ventas que las originaron.
- Los pedidos de compra deben conservar su relación con las necesidades que atienden.
- La recepción de compras y la entrega de productos deben generar sus respectivos movimientos de stock.
- Todo ajuste debe quedar auditado.
- El sistema deberá permitir soportar stock multi-depósito en el futuro.

---

# Riesgos Operativos

- Pérdida de productos.
- Diferencias entre stock físico y stock registrado.
- Movimientos duplicados.
- Productos entregados sin registrar el egreso.
- Compras no recibidas registradas incorrectamente como stock disponible.
- Necesidades de abastecimiento duplicadas o sin actualizar.
- Productos recuperados incorporados al inventario sin evaluación previa.
- Egresos o ajustes que provoquen stock negativo.

---

# Auditoría

Registrar:

- Usuario responsable.
- Fecha y hora.
- Tipo de movimiento.
- Sociedad.
- Producto.
- Cantidad.
- Referencia de origen.
- Observaciones.