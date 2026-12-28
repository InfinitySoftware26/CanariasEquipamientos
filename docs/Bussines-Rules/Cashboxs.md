# Canarias System — Business Rules — Cajas

# Objetivo

Definir las reglas de negocio relacionadas a la gestión de cajas, cuentas financieras, cierres, rendiciones y saldos de cada sociedad.

---

# Descripción General

El sistema manejará la gestión financiera de forma independiente por sociedad.

La caja representa el dinero total disponible de la sociedad. Su saldo es la suma de los saldos de todas sus cuentas financieras. Los cierres diarios se realizan sobre ese total, no sobre una cuenta individual.

El sistema utilizará un modelo básico y configurable de cuentas financieras para representar dónde se encuentra distribuido el dinero de la sociedad, por ejemplo, efectivo, cuentas bancarias, Mercado Pago o fondos de gestión. Los movimientos y transferencias modifican los saldos de las cuentas según su naturaleza.

La gestión financiera del sistema no reemplazará la administración contable completa de la empresa.

---

# Componentes Financieros

* caja
* cuentas
* movimientos
* transferencias
* rendiciones
* cierres
* saldos
* resumen financiero

---

# Reglas Generales

---

## BR-CASH-001

Cada sociedad deberá mantener su gestión financiera de forma independiente.

Los movimientos y saldos de una sociedad no deberán mezclarse con los de otra.

---

## BR-CASH-002

No se permitirá registrar ni modificar manualmente un saldo inicial al abrir la caja.

Al iniciar un nuevo período, el sistema deberá tomar automáticamente como saldo inicial el saldo de cierre del período anterior. Si no existe un cierre anterior, el saldo inicial será cero.

---

## BR-CASH-003

Una sociedad no deberá mantener más de una caja operativa abierta al mismo tiempo.

---

## BR-CASH-004

El cierre de una caja no implica retirar físicamente todo el dinero disponible.

El saldo existente al finalizar un período podrá mantenerse para el siguiente período.

Ejemplo:

```text
Día 1
Saldo final: $60.000

Día 2
Saldo inicial: $60.000
```

El traspaso del saldo entre días representa continuidad financiera y no un movimiento de transferencia.

---

# Saldos

---

## BR-CASH-005

El saldo de una cuenta deberá calcularse a partir de:

```text
Saldo inicial
+
Ingresos
-
Egresos
-
Transferencias salientes
+
Transferencias entrantes
```

El saldo total de caja de la sociedad deberá calcularse como la suma de los saldos de todas sus cuentas financieras.

Los ingresos y egresos modifican el saldo de la cuenta afectada y, por lo tanto, el saldo total de caja. Las transferencias entre cuentas solo redistribuyen el dinero y no modifican el total de caja.

---

## BR-CASH-006

El sistema deberá calcular el saldo financiero en backend.

Los valores mostrados en el resumen no deberán depender de cálculos manuales realizados en frontend.

---

## BR-CASH-007

El resumen financiero deberá representar información calculada a partir de los saldos y movimientos registrados.

El resumen no deberá almacenarse como un movimiento independiente.

---

## BR-CASH-008

El cierre diario corresponde al saldo total de caja, calculado como la suma de los saldos de todas las cuentas financieras de la sociedad. No corresponde al saldo de una cuenta individual.

El cierre solo podrá confirmarse cuando el saldo total declarado coincida con el saldo total calculado por el sistema. Si existe una diferencia, deberá resolverse antes de cerrar la caja.

Al cerrar una caja el sistema deberá conservar:

* saldo inicial total;
* saldo total calculado por el sistema;
* saldo total declarado al cierre;
* fecha de cierre.

El saldo total declarado y el saldo total calculado deberán coincidir en todo cierre confirmado.

---

## BR-CASH-019 — Dinero en la calle

El sistema deberá mostrar un indicador denominado **Dinero en la calle**, que represente el total de deuda pendiente de cobro correspondiente a las ventas financiadas cuyos productos fueron entregados y cuyas financiaciones continúan vigentes.

Este indicador deberá contemplar todas las cuotas pendientes de pago, tanto vencidas como futuras.

El importe pendiente de cada financiación deberá calcularse considerando los importes adeudados y descontando los pagos efectivamente realizados.

El cálculo deberá realizarse a partir de la información registrada en los módulos de Financiación y Pagos.

---

## BR-CASH-020 — Separación entre dinero disponible y deuda pendiente

El Dinero en la calle representa deuda pendiente de cobro y no dinero disponible de la sociedad.

Por lo tanto:

* no forma parte del saldo de ninguna cuenta financiera;
* no se suma al saldo total de caja;
* no representa efectivo ni fondos disponibles;
* no genera ingresos financieros por el solo hecho de existir una cuota pendiente;
* no debe confundirse con el dinero efectivamente cobrado.

El indicador deberá presentarse de manera independiente al saldo disponible de Caja, permitiendo distinguir claramente el dinero que la sociedad posee del dinero que todavía debe cobrar.

---

## BR-CASH-021 — Exclusión del cierre y arqueo

El Dinero en la calle no deberá formar parte del cierre diario ni del arqueo de caja.

El saldo declarado y el saldo calculado al cierre deberán contemplar exclusivamente el dinero disponible representado por las cuentas financieras de la sociedad.

El indicador podrá visualizarse como información complementaria en el resumen de Caja, pero no deberá modificar los importes utilizados para confirmar el cierre.

---

## BR-CASH-022 — Cancelación de deuda por devolución de productos

Cuando Administración acepte la devolución de un producto recuperado por falta de pago, deberá cancelarse la totalidad de la deuda pendiente correspondiente a la financiación asociada a esa operación.

La cancelación deberá incluir:

* cuotas vencidas e impagas;
* cuotas futuras pendientes de pago.

Una vez confirmada la cancelación, el importe correspondiente deberá dejar de formar parte del Dinero en la calle.

La cancelación deberá afectar exclusivamente la financiación asociada a la operación devuelta y no deberá modificar otras financiaciones del mismo cliente.

---

## BR-CASH-023 — Conservación de historial de deuda cancelada

La cancelación de una deuda por devolución aceptada no deberá eliminar ni modificar destructivamente los registros históricos de la operación.

Se deberá conservar la información de:

* venta asociada;
* financiación;
* cuotas;
* pagos realizados;
* importe cancelado;
* fecha de cancelación;
* motivo de cancelación;
* referencia a la devolución correspondiente.

La cancelación deberá quedar registrada y trazable.

Una misma deuda no podrá cancelarse más de una vez.

---

## BR-CASH-024 — Independencia entre cancelación de deuda y stock

La cancelación de la deuda por devolución de un producto no representa un ingreso de dinero a Caja ni genera automáticamente un ingreso de stock.

La cancelación financiera y la eventual reincorporación del producto al stock son operaciones independientes.

Si Administración determina que el producto se encuentra en condiciones de volver a comercializarse, deberá registrar su ingreso al stock mediante el mecanismo correspondiente del módulo Productos.

La devolución aceptada no deberá generar movimientos financieros de ingreso por el importe de la deuda cancelada.

---

# Cierres Diarios

---

## BR-CASH-009

El cierre de caja representa el cierre de un período operativo.

El cierre no elimina movimientos ni reinicia el dinero disponible.

---

## BR-CASH-010

El siguiente período deberá comenzar con el saldo total de caja declarado al cierre del período anterior, asignado automáticamente por el sistema y sin permitir su edición manual.

---

# Rendiciones

---

## BR-CASH-011

Todo cobrador deberá realizar un cierre diario de su jornada de cobranza.

---

## BR-CASH-012

La administración deberá validar la rendición correspondiente antes de que la cobranza rendida impacte financieramente como ingreso de la sociedad.

---

## BR-CASH-013

Una rendición deberá asociarse al cobrador responsable y conservar la trazabilidad de la cobranza realizada.

---

## BR-CASH-014

Una misma rendición no podrá generar más de un impacto financiero.

---

## BR-CASH-015

Cuando una rendición sea validada, el dinero rendido deberá registrarse como ingreso en la cuenta financiera correspondiente.

El movimiento deberá conservar la referencia a la rendición y al cierre que le dieron origen.

---

# Cuentas Financieras

---

## BR-CASH-016

Las cuentas financieras deberán ser configurables por sociedad.

El sistema no deberá depender de nombres de cuentas definidos en código.

---

## BR-CASH-017

Una sociedad podrá disponer de distintas cuentas financieras según sus necesidades operativas.

Por ejemplo:

* efectivo;
* cuenta bancaria;
* cuenta de Mercado Pago;
* fondo de gestión.

---

## BR-CASH-018

Las cuentas deberán permitir identificar como mínimo:

* sociedad;
* nombre;
* estado;
* tipo o finalidad de la cuenta.

---

# Transferencias

---

## BR-CASH-025

Una transferencia representa un movimiento real de dinero entre dos cuentas financieras.

Toda transferencia deberá identificar:

* cuenta origen;
* cuenta destino;
* importe;
* concepto;
* usuario responsable;
* fecha.

---

## BR-CASH-026

Una transferencia no modifica el dinero total de la sociedad.

Únicamente modifica la distribución del dinero entre cuentas.

Por lo tanto, la transferencia no modifica el saldo total de caja ni el saldo declarado en el cierre diario.

Ejemplo:

```text
Cuenta operativa: $500.000
Fondo de Gestión: $0

Transferencia: $100.000

Cuenta operativa: $400.000
Fondo de Gestión: $100.000

Total sociedad: $500.000
```

---

## BR-CASH-027

Los movimientos de dinero entre cuentas no deberán confundirse con el saldo inicial o final de una caja.

El saldo que permanece de un día al siguiente no genera una transferencia.

---

## BR-CASH-028

Todo pago a un proveedor que afecte una cuenta financiera deberá registrarse como un egreso y mantener su relación con el pago y el proveedor correspondiente.

El movimiento deberá permitir identificar:

* proveedor;
* pago relacionado;
* importe efectivamente abonado;
* fecha;
* cuenta afectada;
* método de pago;
* concepto u observaciones;
* usuario responsable.

El registro del egreso no deberá duplicar el pago al proveedor. La relación entre ambos deberá permitir consultar el detalle del pago desde el movimiento de caja y el movimiento asociado desde el historial del proveedor.

---

# Restricciones

* No se permiten movimientos sin sociedad.
* No se permiten saldos o importes financieros negativos inválidos.
* No se permiten transferencias sin cuenta origen y cuenta destino.
* No se permiten transferencias por importes superiores al saldo disponible de la cuenta origen.
* No se permiten cierres duplicados.
* No se permiten rendiciones duplicadas.
* No se permiten eliminaciones físicas de movimientos financieros.
* El Dinero en la calle no deberá incorporarse a los saldos de las cuentas financieras ni al saldo total de Caja.
* La cancelación de una deuda no deberá generar un ingreso financiero.

---

# Consideraciones Operativas

* Cada sociedad administra sus propios fondos.
* La caja operativa mantiene continuidad de saldo entre períodos.
* Las rendiciones de cobradores pueden realizarse posteriormente al cierre de la jornada.
* Administración valida la rendición antes de su impacto financiero.
* Las cuentas permiten representar diferentes lugares o medios donde se encuentra el dinero.
* El Dinero en la calle deberá mostrarse como indicador informativo independiente del dinero disponible.
* La deuda pendiente deberá contemplar cuotas vencidas y futuras de financiaciones vigentes con productos entregados.
* Las devoluciones aceptadas por falta de pago deberán cancelar la deuda restante de la financiación correspondiente, sin generar ingresos de dinero ni reingresos automáticos de stock.
* La empresa podrá continuar utilizando Excel para controles administrativos y financieros que no formen parte del alcance inicial.

---

# Consideraciones Técnicas

* Los cálculos financieros deberán realizarse en backend.
* Las operaciones financieras deberán mantener trazabilidad.
* Los movimientos deberán ser inmutables.
* Los saldos deberán calcularse a partir de los movimientos registrados.
* Las operaciones críticas deberán ejecutarse de forma transaccional.
* El modelo deberá permitir agregar nuevas cuentas sin modificar la lógica de negocio principal.
* El indicador Dinero en la calle deberá obtenerse a partir de la información de financiaciones, cuotas y pagos, sin duplicar ni almacenar como movimiento financiero los importes pendientes de cobro.
* Las cancelaciones de deuda deberán conservar su registro histórico y evitar duplicaciones.

---

# Riesgos Operativos

* Diferencias entre dinero declarado y dinero calculado.
* Rendiciones no realizadas.
* Rendiciones duplicadas.
* Transferencias incorrectas.
* Movimientos sin trazabilidad.
* Confusión entre dinero disponible y deuda pendiente de cobro.
* Inclusión incorrecta de deuda pendiente en los saldos o cierres de Caja.
* Cancelaciones duplicadas o incorrectas de financiaciones por devoluciones.

---

# Auditoría

Registrar:

* usuario;
* fecha;
* sociedad;
* cuenta;
* tipo de operación;
* importe;
* concepto;
* cuenta origen;
* cuenta destino cuando corresponda;
* referencia a la operación relacionada;
* aprobador cuando corresponda.

Las cancelaciones de deuda por devoluciones aceptadas deberán conservar además la referencia a la venta, financiación y devolución asociadas, el importe cancelado, el motivo y la fecha de la operación.

---

# Consideraciones Futuras

Futuras versiones podrán incorporar:

* Fondo de Gestión con acceso restringido;
* gestión financiera detallada;
* mayor clasificación de gastos;
* gestión completa de compras;
* control financiero avanzado;
* indicadores de rentabilidad;
* gestión de salarios;
* gestión de comisiones;
* gestión de anticipos;
* gestión de rendimientos financieros;
* inversiones;
* automatización de reportes actualmente realizados en Excel;
* integración con otros sistemas financieros o contables.

La conciliación bancaria automática no forma parte del alcance definido para el proyecto.

---

# Estado

Documento actualizado Sprint 05.

Alcance definido para la primera versión:

* caja por sociedad;
* cuentas financieras básicas;
* apertura y cierre;
* saldos;
* movimientos;
* transferencias;
* rendiciones;
* impacto financiero de rendiciones validadas;
* resumen financiero básico;
* indicador informativo de Dinero en la calle, separado del dinero disponible;
* visualización de la deuda pendiente de cobro de financiaciones vigentes;
* exclusión de la deuda pendiente de los saldos y cierres de Caja;
* registro de cancelaciones de deuda por devoluciones aceptadas, conservando su historial.

El detalle financiero y administrativo actualmente gestionado mediante Excel permanecerá parcialmente fuera del sistema hasta futuras versiones.