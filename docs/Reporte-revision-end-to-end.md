# Reporte de revisión end-to-end

**Proyecto:** Canarias Equipamientos  
**Fecha:** 16 de diciembre de 2026  
**Rama revisada:** `feat/role-dashboards`  
**Estado:** mejoras implementadas en los flujos revisados; auditoría funcional integral todavía abierta.

## 1. Objetivo de la revisión

Se contrastaron los flujos principales del frontend y el backend con las reglas de negocio documentadas, priorizando los documentos vigentes del Sprint 05. El trabajo buscó que las acciones visibles para cada rol utilicen rutas existentes y que las operaciones comerciales y de cobranza respeten las restricciones descritas por el cliente.

No se declara el proyecto completo: durante la revisión se confirmaron módulos sin interfaz o sin lógica, y hay reglas documentales que todavía requieren definición funcional.

## 2. Cambios realizados

### Dashboards por rol

- **Administración:** el indicador de cierres ahora cuenta los cierres pendientes consultados al backend, en lugar de mostrar un cero fijo.
- **Vendedor:** el dashboard calcula las ventas de la fecha actual y conserva la comisión mensual de ventas cerradas. Se añadieron estados de carga, error y reintento; se ajustaron los rótulos para que describan ventas cerradas y pendientes.
- **Cobrador:** se añadieron datos reales de pagos, hojas de ruta y cierre diario; se muestran visitas fallidas y tareas ambientales/de entrega pendientes. La vista presenta carga y errores con reintento.
- Las pantallas mantienen los componentes, colores y patrones visuales ya existentes.

**Necesidad atendida:** cada rol ve indicadores derivados de su actividad real, puede distinguir una carga fallida de un resultado vacío y tiene acciones que llevan al flujo operativo correspondiente.

### Navegación y cobranza

- Se reemplazaron los enlaces a `/collections`, ruta inexistente, por `/installments` para administración/gerencia y por `/route-sheets/collector` para el cobrador.
- Las acciones del dashboard del cobrador para registrar cobros ahora llevan a sus hojas de ruta; el cierre diario lleva a `/closures/new`.
- El endpoint de lectura de pagos habilita al cobrador y fuerza el filtro por su propio `staffId`, ignorando filtros de cobrador enviados por el cliente.
- Se retiró al cobrador del alta genérica `POST /payments`; el flujo de registro de cobros continúa siendo el de la hoja de ruta asignada.

**Necesidad atendida:** los cobros se inician desde el proceso documentado y no desde una pantalla inexistente ni desde el alta genérica.

### Ventas, asignación y entrega

- La creación de ventas queda habilitada para SELLER y ADMIN, sin MANAGER, de acuerdo con las reglas comerciales consultadas.
- La validación ambiental queda limitada al COLLECTOR.
- La entrega y el registro de intento fallido quedan limitados al COLLECTOR. Las operaciones de visita, entrega e intento fallido verifican que el cobrador sea el asignado; no basta con que la venta todavía no tenga asignación.
- Se añadió un DTO para la confirmación de entrega. El backend exige confirmar el producto, que la venta esté pendiente de entrega y que exista fecha coordinada.
- Cuando la primera cuota debe cobrarse con la entrega, el backend no marca la venta como entregada hasta que la cuota esté pagada por completo.
- La recepción de DNI, contrato y comprobante de servicio queda registrada en la validación de entrega. Los campos opcionales no seleccionados se guardan como `false`.
- El servicio de frontend que llama a `PATCH /sales/:id/deliver` ahora envía el cuerpo requerido.

**Necesidad atendida:** la entrega directa aplica controles que antes solo estaban en el proceso de hoja de ruta y deja trazabilidad explícita de producto y documentación.

### Productos y proveedores

- Se añadieron `supplierId` e `isReturned` al producto con migración segura y actualización del baseline/manifiesto.
- El backend valida que el proveedor pertenezca a la sociedad activa y que las operaciones de detalle/edición/desactivación no crucen sociedades.
- El formulario permite asociar proveedor y marcar un producto devuelto; el listado lo identifica visualmente. La categoría se retiró de la interfaz según la guía de integración.
- El cambio individual de precio solicita confirmación y escribe un historial auditable con precio anterior/nuevo, usuario, sociedad y fecha.
- ADMIN y SUPER_ADMIN pueden aplicar aumento global a todos los productos activos o a una selección; el porcentaje se valida, se redondea a dos decimales y el lote se actualiza junto con su auditoría en una transacción. Se puede excluir productos devueltos.
- El historial de precios del producto ya está disponible desde la interfaz, con estados de carga, error y vacío.
- Se añadieron historial de ventas paginado, estadísticas por producto y ranking de más vendidos, todos derivados de `SALE_PRODUCTS` y limitados a la sociedad activa. Se excluyen del cálculo las ventas pendientes de validación o rechazadas.
- Se habilitó el acceso de lectura al catálogo y a estas estadísticas para SELLER y se añadió la entrada de Productos a su navegación; COLLECTOR no tiene acceso al módulo.
- El stock físico no se presenta como implementado: queda pendiente el módulo de movimientos y disponibilidad.

### Caja y movimientos

- Las consultas de detalle, saldo, cierre y PDF validan que la caja pertenezca a la sociedad activa; el PDF recibe la identidad del usuario autenticado.
- La consulta de movimientos por caja comprueba primero el alcance de sociedad y el alta de un movimiento rechaza cajas cerradas.
- Se añadieron pruebas para impedir la lectura cruzada de movimientos por caja y el registro en una caja cerrada.
- No se agregó una cuenta de destino a transferencias ni se enlazaron automáticamente pagos y cobros con caja: esos contratos/reglas aún no existen en el backend.

### Identidad histórica de cuotas

- La regeneración del plan actualiza las cuotas existentes por número, conservando su `installmentId`; ya no borra y recrea todas las cuotas sin pagos.
- Si se reduce el número de cuotas, solo se eliminan las cuotas sobrantes.
- Se añadieron pruebas unitarias para comprobar conservación de identificadores y eliminación de cuotas excedentes.

**Necesidad atendida:** pagos, recibos e historial que referencian una cuota no pierden su identidad cuando se reprograma el plan.

### Reportes

- Se habilitó la descarga del reporte Excel de pagos a proveedores desde `/reports`, con filtros de fecha.
- Se añadió la descarga contextual del PDF de hoja de ruta tanto en el detalle administrativo como en el detalle del cobrador, con estado de carga y visualización de errores.
- Se actualizó la documentación de integración para distinguir las descargas ya disponibles de las que siguen pendientes.

**Necesidad atendida:** los usuarios con permisos acceden a reportes implementados en el backend desde el contexto funcional esperado, sin marcar como inexistente el reporte de ruta.

### Caja, movimientos, pagos a proveedores y recibos

- `/balances` ahora permite consultar el saldo calculado de la caja abierta, abrir una caja, declararla cerrada y revisar el historial. Cada caja permite descargar su PDF de cierre.
- `/cash-movements` incluye filtros por fechas/caja, alta de ingresos y egresos, y descarga Excel. Se informa que el contrato backend actual no identifica la caja destino de una transferencia.
- `/supplier-payments` permite registrar pagos con medios aceptados por backend, consultar el historial y exportarlo. La interfaz advierte que el backend no conecta automáticamente estos pagos con la caja ni integra aquí la imputación a facturas.
- `/receipts` permite emitir comprobantes para pagos existentes, mantiene el importe dentro del remanente no recibado en la interfaz, lista recibos y descarga su PDF.
- Los métodos de pago del frontend se alinearon al enum backend (`cash`, `card`, `transfer`, `check`, `mixed`); se quitaron opciones que el servidor rechazaba.
- Se completó el recargo opcional del 21% en pagos por transferencia: se persisten monto base, recargo, total recibido e indicador de aplicación; el formulario general y la cobranza desde hoja de ruta muestran el desglose. La imputación a cuotas conserva solo el monto base.
- Listados, detalle, métricas de cobranzas, recibos y el Excel de cobranzas usan el total efectivamente recibido donde corresponde; los saldos e imputaciones mantienen el monto base.

**Necesidad atendida:** los endpoints operativos de estos módulos cuentan ahora con pantallas visibles y acciones de descarga, sin ocultar las limitaciones de integración contable que todavía quedan.

## 3. Validaciones ejecutadas

| Validación | Resultado |
|---|---|
| Pruebas `SaleInstallmentScheduleService` | Correctas: 2 pruebas |
| Pruebas `PaymentsService` para recargo y base imputada | Correctas: 5 pruebas |
| Build del backend tras los cambios de recargo | Correcto |
| ESLint de los componentes frontend de pagos/cobranza afectados | Correcto |
| Build del backend | Correcto |
| ESLint de los archivos frontend modificados | Correcto; una advertencia preexistente de dependencia de hook en la página administrativa de hoja de ruta |
| `git diff --check` | Correcto |
| ESLint de vistas y servicios financieros agregados | Correcto |
| Pruebas focalizadas de pagos, productos y movimientos de caja | Correctas: 18 pruebas |
| Type-check frontend (`pnpm exec tsc --noEmit --pretty false`) | Correcto tras corregir tipos/imports faltantes en Productos y Recibos |
| Build frontend | Falló por agotamiento de memoria y error interno de Turbopack; no se pudo confirmar el build |
| Navegador | La revisión previa cubrió caja, movimientos, pagos a proveedores, recibos y reportes con respuestas API simuladas. No se validaron las nuevas vistas de Productos: el puerto de vista previa disponible mostró otra aplicación y no se autorizó iniciar un servidor en un puerto alternativo |

El build frontend se debe repetir en un entorno con memoria suficiente.

## 4. Brechas confirmadas que quedan pendientes

1. **Migraciones:** las migraciones de recargo de pagos, proveedor/producto devuelto e historial de precios están preparadas con sus cambios de esquema, pero no se aplicaron a ninguna base real. Deben ejecutarse y verificarse en el entorno autorizado antes de desplegar las entidades/APIs.
2. **Caja y movimientos:** los detalles, saldos, cierres y PDF ahora están delimitados por sociedad; los movimientos por caja validan su sociedad y no se permiten altas en cajas cerradas. Sigue faltando definir una cuenta destino para transferencias, hacer transaccional la sincronización entre el cierre y nuevos movimientos concurrentes, e integrar automáticamente pagos/cobros con caja.
3. **Productos, stock y proveedores:** ya se implementaron proveedor, marca de producto devuelto, historial/aumento de precios, historial de ventas y estadísticas. No existe un módulo backend de existencias ni una vista frontend de facturas de proveedor.
4. **Facturas de proveedores:** la documentación vigente de proveedores pide excluirlas, pero el módulo `supplier-invoices` continúa en el backend. Debe resolverse esta discrepancia antes de retirar datos o código.
5. **Cierres y liquidaciones:** no se confirmó la creación automática de liquidación al validar un cierre. El importe esperado también requiere definición funcional, ya que el cálculo actual puede no incluir entrega y primera cuota.
6. **Reportes:** se integraron pagos a proveedores, movimientos de caja, PDF de caja, recibos y descarga contextual de hojas de ruta. Siguen pendientes los reportes de historial de cliente y venta indicados en los requerimientos.
7. **Vistas incompletas:** Schedule ya lista hojas de ruta y comisiones muestra el historial mensual real. Settings sigue pendiente de integrar con las preferencias disponibles. Las vistas de Productos no se validaron en navegador con backend/datos reales.
8. **Alcance de sociedad/usuario:** esta iteración corrigió permisos concretos de ventas y pagos; no constituye una auditoría exhaustiva de todos los endpoints que reciben identificadores.
9. **Reglas contradictorias:** algunos documentos históricos discrepan entre sí. Para los cambios aplicados se priorizó Sprint 05, pero las ambigüedades restantes requieren confirmación del negocio.

## 5. Estado de entrega

Los cambios están en `feat/role-dashboards` y no se creó ningún commit. La revisión cubre las mejoras descritas, pero todavía no se puede afirmar que todas las funcionalidades, módulos y vistas estén completados de punta a punta. Para cerrar ese alcance, quedan pendientes la migración en un entorno autorizado, las integraciones y definiciones de caja/liquidaciones, stock y la resolución documental sobre facturas de proveedores, además de completar la validación del frontend.
