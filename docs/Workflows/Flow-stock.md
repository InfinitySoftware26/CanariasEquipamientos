# Canarias System — Flujo de Stock

# Objetivo

Documentar el flujo operativo de abastecimiento, compras e inventario físico de productos.

El flujo contempla:

- Generación de necesidades de abastecimiento a partir de las ventas.
- Organización de necesidades por parte de Administración.
- Generación de pedidos de compra.
- Recepción física de productos.
- Registro de movimientos de stock.
- Descuento de stock al completar una entrega.
- Control y auditoría del inventario.

---

# Roles Involucrados

| Rol | Participación |
|---|---|
| ADMIN | Gestión de abastecimiento, compras e inventario. |
| MANAGER | Supervisión de la operación. |
| COLLECTOR | Participación en la entrega de productos. |
| SELLER | Registro de ventas. |

---

# Entidades Involucradas

- product
- stock
- stock_movement
- supply_requirement
- purchase_order
- purchase_order_item
- supplier
- sale
- sale_product
- plan
- promotion
- society

---

# Objetivo Operativo

Gestionar el abastecimiento generado por las ventas, permitiendo que Administración organice las compras y controle el inventario físico de productos.

Se deben distinguir tres conceptos:

- **Ventas pendientes de abastecimiento:** productos y cantidades que Canarias necesita comprar por las ventas realizadas.
- **Pedidos de compra:** productos y cantidades que Administración decide adquirir.
- **Inventario físico / Stock:** productos recibidos físicamente y todavía no entregados.

---

# Consideración Operativa Canarias

Todas las sociedades operan bajo la modalidad:

```text
venta contra compra
```

Por lo tanto:

- Las ventas pueden realizarse sin existencia física inmediata.
- La falta de stock no bloquea la confirmación de una venta.
- Las ventas aprobadas generan necesidades de abastecimiento.
- Administración organiza las compras según las necesidades acumuladas.
- El stock físico se controla independientemente por producto y sociedad.
- El stock físico se actualiza al recibir productos y al completar entregas.

No se utilizan modalidades diferentes de control de stock por sociedad.

---

# Flujo Operativo

---

# Paso 1 — Alta Producto

## Responsable

ADMIN

---

## Acción

Administración registra:

- Nombre del producto.
- Categoría.
- Marca y modelo.
- Descripción.
- Precio.
- Costo.
- Sociedad.
- Estado del producto.

Podrá asociar un proveedor al producto.

---

## Resultado

Se genera:

```text
product
```

---

## Estado Inicial Producto

```text
ACTIVE
```

---

# Paso 2 — Registro de Venta

## Responsable

SELLER

---

## Acción

El vendedor registra una venta mediante un plan, promoción o producto individual, según corresponda.

Cuando la venta se realiza mediante un plan o promoción, los productos y cantidades se obtienen de su composición.

---

## Validación Operativa

La falta de stock físico no debe impedir confirmar una venta.

---

## Resultado

La venta queda registrada y sigue el flujo operativo correspondiente.

Cuando alcanza el estado:

```text
PENDING_DELIVERY
```

se habilita la generación de necesidades de abastecimiento.

---

# Paso 3 — Generación de Necesidades de Abastecimiento

## Responsable

Sistema

---

## Disparador

La venta alcanza el estado:

```text
PENDING_DELIVERY
```

---

## Acción

El sistema identifica los productos que deben entregarse:

- Si la venta corresponde a un plan o promoción, obtiene los productos y cantidades de su composición.
- Si corresponde a un producto individual, utiliza el producto y la cantidad registrados en la operación.

---

## Resultado

Se generan las necesidades de abastecimiento correspondientes.

Se registra:

```text
supply_requirement
```

Cada necesidad conserva su relación con la venta que la originó.

---

## Validaciones

- No generar necesidades duplicadas para una misma operación.
- Conservar la sociedad correspondiente.
- Registrar las cantidades necesarias por producto.
- Actualizar o cancelar las necesidades pendientes si la venta se cancela o deja de estar aprobada antes de la entrega.

---

# Paso 4 — Organización de Necesidades

## Responsable

ADMIN

---

## Acción

Administración consulta las ventas pendientes de abastecimiento.

El sistema agrupa las necesidades por:

- Sociedad.
- Producto.
- Cantidad requerida.

La lista acumula las necesidades generadas por las ventas y permite organizar compras periódicas, por ejemplo, semanalmente.

Administración puede decidir qué cantidad necesita comprar.

La cantidad a comprar puede ser menor que la cantidad requerida si dispone de productos recuperados aptos para reventa u otras unidades disponibles.

Cuando una necesidad se cubre parcialmente, solamente la cantidad cubierta deja de figurar como pendiente. La cantidad restante continúa pendiente de abastecimiento.

---

## Resultado

Las cantidades seleccionadas quedan asignadas a un pedido de compra o cubiertas mediante unidades disponibles.

Las cantidades asignadas dejan de figurar como pendientes, pero permanecen disponibles en el historial.

Las cantidades que todavía no fueron cubiertas continúan pendientes.

No se eliminan registros para reiniciar la lista.

---

# Paso 5 — Generación de Pedido de Compra

## Responsable

ADMIN

---

## Acción

Administración prepara el pedido de compra a partir de las necesidades seleccionadas.

Define:

- Productos.
- Cantidades a comprar.
- Proveedor.
- Sociedad.
- Observaciones.

Un mismo pedido de compra puede incluir varios productos, cada uno con su propia cantidad.

---

## Resultado

Se genera:

```text
purchase_order
```

El pedido conserva la relación con las necesidades de abastecimiento que atiende.

Cada producto y su cantidad quedan registrados como un detalle del pedido:

```text
purchase_order_item
```

---

## Consideración Operativa

La generación del pedido de compra no modifica el stock físico.

El stock se incrementa únicamente cuando los productos son recibidos físicamente.

---

# Paso 6 — Recepción de Productos

## Responsable

ADMIN

---

## Acción

Administración registra la recepción física de los productos comprados.

Debe indicar:

- Producto.
- Cantidad recibida.
- Sociedad.
- Pedido de compra relacionado.
- Observaciones, cuando corresponda.

La cantidad registrada debe corresponder a las unidades efectivamente recibidas.

Si los productos de un pedido llegan en distintas entregas, cada recepción debe registrarse por separado.

---

## Resultado

Se genera un movimiento:

```text
stock_movement
```

Tipo:

```text
IN
```

---

## Consecuencias del Sistema

El sistema:

- Incrementa el stock físico por la cantidad efectivamente recibida.
- Actualiza la cantidad disponible.
- Registra la recepción.
- Conserva la trazabilidad del movimiento.
- Mantiene pendiente la cantidad del pedido que todavía no fue recibida.

---

# Paso 7 — Preparación de Entrega

## Responsable

ADMIN

---

## Acción

Administración organiza la entrega de los productos vendidos.

Verifica la disponibilidad física de todas las unidades necesarias y coordina la entrega.

La entrega solamente podrá concretarse cuando se disponga de la totalidad de los productos correspondientes.

---

## Consideración Operativa

Las compras suelen organizarse durante la semana para abastecer las entregas previstas, que habitualmente se concentran los sábados y lunes.

La falta de disponibilidad física no modifica ni elimina la venta aprobada: la entrega queda pendiente hasta contar con los productos necesarios.

---

# Paso 8 — Entrega y Descuento de Stock

## Responsable

COLLECTOR / Sistema

---

## Disparador

La entrega del producto queda confirmada como completada.

---

## Acción

El sistema registra el egreso de las unidades entregadas.

---

## Resultado

Se genera:

```text
stock_movement
```

Tipo:

```text
OUT
```

---

## Consecuencias del Sistema

El sistema:

- Reduce el stock físico.
- Actualiza la cantidad disponible.
- Registra la entrega como origen del movimiento.
- Conserva la auditoría correspondiente.

---

## Reglas

- El descuento se realiza al completar la entrega, no al registrar la venta.
- No se permiten entregas parciales.
- El producto se entrega completo o no se entrega.
- Una misma entrega no debe generar más de un descuento de stock.
- El stock disponible nunca puede quedar en un valor negativo.

---

# Paso 9 — Productos Recuperados

## Responsable

ADMIN

---

## Acción

Cuando Canarias recupera un producto, Administración evalúa su estado físico.

Si considera que puede volver a comercializarse, registra manualmente su ingreso al inventario.

---

## Resultado

Se genera un movimiento:

```text
stock_movement
```

Tipo:

```text
IN
```

---

## Consideraciones

- La recuperación del producto no genera un ingreso automático al stock.
- Administración decide si el producto está en condiciones de reventa.
- El ingreso físico debe quedar registrado y auditado.
- La cancelación de la deuda y el reingreso al inventario son operaciones independientes.

---

# Paso 10 — Ajustes de Inventario

## Responsable

ADMIN

---

## Acción

Administración puede registrar ajustes por:

- Pérdidas.
- Roturas.
- Diferencias físicas.
- Correcciones de inventario.

---

## Resultado

Se genera un movimiento:

```text
stock_movement
```

Tipo:

```text
ADJUSTMENT
```

---

## Consideraciones

Todo ajuste debe registrar el motivo, la cantidad y el usuario responsable.

---

# Gestión de Proveedores

## Responsable

ADMIN

---

## Acción

Administración podrá:

- Registrar proveedores.
- Asociar proveedores a productos.
- Consultar información de proveedores.
- Consultar pedidos de compra relacionados.

---

## Consideración

Las facturas y los pagos a proveedores pertenecen a los procesos administrativos y financieros correspondientes, y no forman parte del flujo de stock.

Los pagos no deben modificar directamente el inventario.

La recepción física de productos es la que genera el ingreso al inventario.

---

# Reasignación de Inventario

Futuro:

- Múltiples depósitos.
- Transferencias entre depósitos.
- Transferencias de stock entre sociedades.

Estas funcionalidades no forman parte del flujo inicial.

---

# Validaciones Obligatorias

- Producto activo para las operaciones comerciales correspondientes.
- Sociedad válida.
- Necesidades de abastecimiento relacionadas con ventas aprobadas.
- No generar necesidades duplicadas.
- No descontar stock antes de completar una entrega.
- No incrementar stock antes de recibir físicamente los productos.
- No permitir movimientos sin trazabilidad.
- No permitir que el stock disponible quede negativo.
- Los productos recuperados requieren autorización de Administración para ingresar al inventario.

---

# Auditoría

Registrar:

- Movimientos de stock.
- Usuario responsable.
- Fecha y hora.
- Producto.
- Sociedad.
- Cantidad.
- Tipo de movimiento.
- Referencia de origen.
- Observaciones.
- Modificaciones y ajustes realizados.

---

# Métricas Operativas

El sistema podrá consultar:

- Stock físico actual por producto y sociedad.
- Ventas pendientes de abastecimiento.
- Cantidades asignadas a pedidos de compra.
- Cantidades recibidas.
- Productos pendientes de entrega.
- Historial de movimientos de inventario.

---

# Seguridad

- JWT obligatorio.
- Permisos según rol.
- Operaciones administrativas protegidas.
- Auditoría obligatoria.

---

# Escalabilidad Futura

Preparado para evaluar:

- Depósitos múltiples.
- Códigos de barras.
- QR inventory.
- Inventario mobile.
- Integración ecommerce.
- Control por números de serie.
- Importaciones Excel.

---

# Estado Actual

Workflow actualizado para reflejar el modelo de compra post-venta y gestión de inventario físico de Canarias.