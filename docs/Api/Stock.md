# API de Stock y Abastecimiento

## Alcance

El módulo administra existencias por producto y sociedad, registra movimientos
trazables, genera necesidades cuando se aprueba una venta y controla pedidos,
recepciones y reservas para la entrega.

La sociedad siempre se obtiene del JWT. Las cantidades no se envían en el
contexto de usuario ni se calculan en el frontend.

## Base y permisos

```text
/api/v1/stock
```

Las consultas de saldos permiten `ADMIN`, `MANAGER`, `SUPER_ADMIN` y `SELLER`.
Necesidades, movimientos y pedidos, además de todas las escrituras, requieren
`ADMIN`, `MANAGER` o `SUPER_ADMIN`.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/balances` | Saldo por producto de la sociedad |
| GET | `/requirements` | Necesidades abiertas de abastecimiento |
| GET | `/movements` | Últimos 200 movimientos de inventario |
| GET | `/purchase-orders` | Pedidos con proveedor e ítems |
| POST | `/purchase-orders` | Crear un pedido y asignar cantidades a necesidades |
| POST | `/purchase-orders/:id/receive` | Confirmar recepción física |
| POST | `/purchase-orders/:id/cancel` | Cancelar pedido abierto y liberar lo ordenado |
| POST | `/movements` | Registrar ingreso o egreso manual autorizado |
| POST | `/recovered-products` | Reingresar un producto devuelto autorizado |

### Crear pedido de compra

```json
{
  "supplierId": "uuid",
  "notes": "Pedido semanal",
  "items": [
    {
      "productId": "uuid",
      "stockRequirementId": "uuid",
      "quantity": 2
    }
  ]
}
```

Cada cantidad asociada a una necesidad queda limitada a la cantidad todavía
pendiente de abastecer. La creación del pedido no incrementa existencias.

### Registrar movimiento manual

```json
{
  "productId": "uuid",
  "type": "income",
  "quantity": 2,
  "notes": "Ajuste autorizado"
}
```

Los egresos no pueden consumir stock ya reservado ni dejar un saldo negativo.
Los ingresos se asignan primero a las necesidades abiertas más antiguas. El
reingreso de producto recuperado solo admite productos marcados como devueltos.

## Integración con ventas

Al aprobar una venta se crea una necesidad por producto. El stock existente se
reserva de forma FIFO. Coordinar o reintentar una entrega verifica que la venta
esté abastecida. Al confirmar la entrega, el backend descuenta y registra una
única salida por producto; los reintentos no vuelven a debitar.

La recepción de un pedido aumenta existencias y reserva lo recibido para la
necesidad asociada. El producto solo queda listo para entregar cuando la
cantidad reservada cubre lo solicitado.

## Migración

Las tablas se crean mediante migraciones TypeORM. No se debe ejecutar una
migración contra una base real sin autorización y una copia de seguridad.
