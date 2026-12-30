# Alertas automáticas por mora

## API interna

Las alertas se generan diariamente a las 09:00 (America/Argentina/Buenos_Aires)
cuando dos cuotas consecutivas de la misma venta ya vencieron y conservan
saldo impago. La fecha de vencimiento debe ser anterior al día de ejecución.
Las cuotas refinanciadas o pagadas no generan alertas.

La detección crea, dentro de una transacción, un registro idempotente por
sociedad, venta y par de cuotas, una notificación interna y sus entregas a
ADMIN/MANAGER. No se envían correos y la alerta no ejecuta recupero ni
refinanciación.

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/overdue-alerts?status=pending` | Listar alertas de la sociedad |
| PATCH | `/overdue-alerts/:id/attend` | Marcar alerta atendida |

Las rutas están disponibles para `ADMIN`, `MANAGER` y `SUPER_ADMIN`. El estado
de atención es `pending` o `attended`; marcar una alerta atendida no cambia
pagos ni cuotas.
