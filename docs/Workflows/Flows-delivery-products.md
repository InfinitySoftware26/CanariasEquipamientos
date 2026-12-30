# Canarias System — Flujo de Entrega

# Objetivo

Documentar el flujo operativo completo del proceso de entrega de productos.

El flujo contempla:

* preparación de la entrega
* coordinación de fecha
* generación de cuotas
* asignación de cobrador
* hoja de ruta
* entrega de productos
* validación de entrega
* descuento de stock
* actualización de estados

---

# Roles Involucrados

| Rol | Participación |
|---|---|
| ADMIN | Organiza y coordina entregas |
| COLLECTOR | Realiza la entrega |
| SELLER | Consulta el estado de la venta |
| MANAGER | Supervisión |

---

# Entidades Involucradas

* sale
* product
* delivery
* route_sheet
* route_item
* installment
* stock_movement
* customer
* society

---

# Objetivo Operativo

Gestionar correctamente la entrega física de los productos vendidos, manteniendo la relación entre la venta, las cuotas generadas y los movimientos de inventario.

---

# Flujo Operativo

---

# Paso 1 — Venta Pendiente de Entrega

## Responsable

Sistema

---

## Disparador

La venta supera la validación administrativa y la visita ambiental.

---

## Resultado

La venta pasa a:

```text
PENDING_DELIVERY
```

---

## Consecuencias Operativas

El sistema:

* habilita la coordinación de la entrega;
* mantiene la venta pendiente hasta que Administración coordine la fecha;
* conserva la información comercial y financiera de la operación.

La aprobación de la visita ambiental no constituye por sí misma el momento habitual de generación de cuotas.

---

# Paso 2 — Coordinación de Entrega y Generación de Cuotas

## Responsable

ADMIN

---

## Acción

Administración coordina la entrega e indica la fecha prevista.

---

## Disparador

Se registra la fecha de entrega de la venta.

---

## Consecuencias del Sistema

El sistema:

* registra la fecha coordinada;
* genera las cuotas correspondientes a la venta;
* establece sus fechas de vencimiento según la configuración de financiación y cobranza;
* conserva la relación de las cuotas con la venta.

La generación de cuotas se realiza al coordinar la entrega, no al aprobar la visita ambiental.

---

# Paso 3 — Preparación Operativa

## Responsable

ADMIN

---

## Acción

Administración organiza:

* fecha de entrega;
* cobrador asignado;
* disponibilidad física de los productos;
* logística operativa.

---

## Regla Operativa

Todas las sociedades trabajan bajo la modalidad de compra post-venta.

La venta puede estar aprobada aunque todavía no se disponga físicamente de los productos. Sin embargo, la entrega deberá permanecer pendiente hasta contar con las unidades necesarias.

---

# Paso 4 — Asignación a Hoja de Ruta

## Responsable

ADMIN

---

## Acción

Administración agrega la entrega a:

```text
route_sheet
```

---

## Resultado

Se genera:

```text
route_item
```

Tipo:

```text
DELIVERY
```

La entrega queda asociada a la hoja de ruta correspondiente.

---

# Paso 5 — Inicio del Recorrido

## Responsable

COLLECTOR

---

## Acción

El cobrador inicia la jornada asignada.

---

## Resultado

La hoja de ruta pasa a:

```text
IN_PROGRESS
```

---

# Paso 6 — Entrega de Producto

## Responsable

COLLECTOR

---

## Acción

El cobrador:

* entrega el producto;
* confirma la recepción;
* registra las observaciones correspondientes;
* completa las validaciones operativas de la entrega.

---

## Resultado

La entrega pasa a:

```text
DELIVERED
```

---

## Consecuencias Operativas

La venta pasa a:

```text
DELIVERED
```

---

## Consecuencias del Sistema

El sistema:

* registra el historial de entrega;
* habilita la cobranza activa;
* actualiza las métricas operativas;
* registra la documentación recibida, cuando corresponda.

---

# Paso 7 — Impacto en Stock

## Responsable

Sistema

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

* descuenta las unidades entregadas del stock físico;
* actualiza la cantidad disponible;
* relaciona el movimiento con la entrega que lo originó;
* conserva la trazabilidad del movimiento.

---

## Reglas

* El descuento se realiza al completar la entrega, no al registrar la venta.
* No se permiten entregas parciales.
* Una misma entrega no debe generar más de un descuento de stock.
* No se debe permitir que el stock disponible quede negativo.

---

# Paso 8 — Finalización Operativa

## Responsable

COLLECTOR

---

## Acción

El cobrador finaliza el recorrido.

---

## Resultado

La hoja de ruta pasa a:

```text
COMPLETED
```

---

# Casos Especiales

---

# Cliente Ausente

El cobrador podrá registrar:

```text
FAILED_DELIVERY
```

---

## Consecuencias

* La entrega queda pendiente de reprogramación.
* La venta permanece activa.
* Se registra la observación operativa.
* No se descuenta stock por una entrega no completada.

---

# Producto No Disponible

Administración podrá:

* mantener la entrega pendiente;
* reprogramar la fecha;
* organizar el abastecimiento necesario.

La falta de disponibilidad física no elimina ni cancela la venta aprobada.

---

# Reasignación de Cobrador

La entrega podrá:

* cambiar de cobrador;
* cambiar de hoja de ruta;
* reorganizarse según las necesidades operativas.

Los cambios deberán conservar la trazabilidad correspondiente.

---

# Validaciones Obligatorias

* venta en estado habilitado para entrega;
* cliente válido;
* fecha de entrega coordinada;
* productos físicamente disponibles;
* hoja de ruta activa;
* cobrador autorizado;
* cuotas generadas al coordinar la entrega;
* no generar descuentos de stock duplicados;
* no permitir stock negativo.

---

# Auditoría

Registrar:

* cobrador responsable;
* fecha coordinada;
* fecha efectiva de entrega;
* observaciones;
* reprogramaciones;
* cambios operativos;
* movimientos de stock asociados.

---

# Métricas Operativas

El sistema calculará:

* entregas realizadas;
* entregas pendientes;
* entregas fallidas;
* efectividad operativa.

---

# Seguridad

* JWT obligatorio.
* Permisos por rol.
* Filtrado por sociedad.
* Auditoría de operaciones.

---

# Escalabilidad Futura

Preparado para:

* firma digital del cliente;
* fotografía de entrega;
* tracking GPS;
* geolocalización;
* aplicación mobile;
* entregas offline.

---

# Estado Actual

Workflow actualizado para reflejar la coordinación administrativa de entregas, la generación de cuotas y el impacto del inventario físico.