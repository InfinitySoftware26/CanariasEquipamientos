# Business Rules — Suppliers

**Documento actualizado — Sprint 05**

---

# 1. Objetivo

Definir las reglas de negocio correspondientes a la gestión de proveedores de Canarias System.

El módulo debe permitir administrar la información comercial de los proveedores, relacionarlos con los productos y registrar los pagos realizados.

El módulo debe mantenerse simple y orientado a las necesidades comerciales de Canarias.

---

# 2. Alcance

El módulo comprende:

* Alta de proveedores.
* Consulta de proveedores.
* Modificación de proveedores.
* Activación/desactivación.
* Relación proveedor → productos.
* Registro de pagos realizados a proveedores.
* Consulta del historial de pagos.
* Consulta de recibos asociados a los pagos.
* Integración de pagos con movimientos de caja.
* Selección de la cuenta financiera de origen del pago.
* Trazabilidad por sociedad y usuario.

---

# 3. Proveedor

Un proveedor representa una entidad comercial a la cual Canarias adquiere productos o servicios.

Cada proveedor pertenece a una sociedad.

### Datos principales

* `supplierId`
* `societyId`
* `name`
* `taxId`
* `phone`
* `email`
* `address`
* `active`
* `createdAt`
* `updatedAt`

Los datos fiscales y de contacto son informativos y permiten identificar al proveedor y facilitar la comunicación comercial.

**BR-SUP-001 — Información del proveedor**

El proveedor debe almacenar sus datos comerciales y de identificación, manteniendo su pertenencia a una sociedad.

---

# 4. Sociedad

Todo proveedor pertenece a una sociedad.

Las operaciones sobre proveedores deben respetar el contexto de sociedad obtenido del usuario autenticado.

Un usuario no debe poder operar sobre proveedores pertenecientes a otra sociedad.

Los productos y pagos asociados a un proveedor también deben pertenecer a la misma sociedad.

**BR-SUP-002 — Aislamiento por sociedad**

Un proveedor, sus productos asociados y sus pagos deben pertenecer a la misma sociedad. Ningún usuario puede operar sobre proveedores de otra sociedad.

---

# 5. Alta de proveedor

La creación de un proveedor requiere como mínimo:

* Nombre.

Los siguientes datos son opcionales:

* CUIT / identificación fiscal.
* Teléfono.
* Email.
* Dirección.

El proveedor se crea inicialmente como activo.

**BR-SUP-003 — Alta de proveedor**

El sistema debe permitir crear un proveedor con su nombre como único dato obligatorio. Los demás datos comerciales son opcionales y el proveedor se crea inicialmente activo.

---

# 6. Modificación

Los datos comerciales del proveedor pueden modificarse mediante la operación de actualización.

La modificación no debe alterar:

* Pagos históricos.
* Recibos emitidos.
* Movimientos de caja.
* Relaciones existentes con productos.

Los cambios en los datos del proveedor no deben modificar la información histórica de las operaciones realizadas.

**BR-SUP-004 — Modificación de datos**

La modificación de un proveedor no debe alterar las operaciones históricas ni las relaciones existentes con productos.

---

# 7. Activación y desactivación

Los proveedores no deben eliminarse físicamente cuando dejan de utilizarse.

La operación de baja corresponde a una **desactivación lógica** mediante `active = false`.

Un proveedor desactivado:

* Permanece almacenado.
* Conserva sus datos históricos.
* Conserva sus relaciones existentes.
* No debe aparecer como opción para nuevas asociaciones de productos.
* No debe poder seleccionarse para nuevos pagos.

La desactivación no debe impedir la consulta de pagos, recibos ni movimientos históricos.

**BR-SUP-005 — Desactivación lógica**

Los proveedores deben desactivarse mediante `active = false`, sin eliminar sus registros ni perder su información histórica.

Un proveedor desactivado no puede utilizarse en nuevas asociaciones de productos ni en nuevos pagos, pero sus relaciones y operaciones anteriores deben conservarse.

---

# 8. Relación Proveedor → Producto

Cada producto puede tener asociado un proveedor mediante:

```text
PRODUCT.supplierId → SUPPLIER.supplierId
```

La relación es:

```text
1 Supplier
   ↓
N Products
```

El proveedor se almacena directamente en el producto mediante `supplierId`.

No se requiere una tabla intermedia para esta relación.

**BR-SUP-006 — Relación directa**

Un proveedor puede estar asociado a múltiples productos y cada producto puede tener asociado un proveedor mediante `supplierId`, sin necesidad de una tabla intermedia.

---

# 9. Reglas de asociación con productos

Al crear un producto, el sistema debe permitir seleccionar un proveedor de una lista de proveedores previamente registrados y activos de la misma sociedad.

Al asociar un proveedor a un producto:

* El `supplierId` debe corresponder a un proveedor existente.
* El proveedor debe pertenecer a la misma sociedad.
* Para nuevas asociaciones, el proveedor debe estar activo.

El producto no debe duplicar información comercial del proveedor.

Debe almacenar únicamente su referencia:

```text
supplierId
```

La información del proveedor se obtiene desde la entidad `Supplier`.

La asociación de un proveedor a un producto no implica la existencia de stock ni genera ingresos, movimientos de stock, registros de compra o pagos.

Las existencias de los productos se administran exclusivamente desde el módulo Stock.

La recepción física de productos es la que genera el ingreso correspondiente al inventario, independientemente de la asociación del proveedor.

Modificar el proveedor asociado no debe modificar las existencias del producto ni generar movimientos de stock.

Modificar las existencias no debe modificar el proveedor asociado.

**BR-SUP-007 — Selección de proveedor al crear un producto**

Al crear un producto, debe poder seleccionarse un proveedor existente y activo de la misma sociedad.

**BR-SUP-008 — Independencia entre proveedor y stock**

La selección o modificación del proveedor asociado no debe generar ingresos ni movimientos de stock, registrar compras ni generar pagos. La gestión de existencias corresponde exclusivamente al módulo Stock.

---

# 10. Desactivación de un proveedor asociado a productos

La desactivación de un proveedor no debe eliminar ni romper las relaciones existentes con productos.

Los productos conservan su `supplierId`.

El proveedor desactivado:

* Continúa siendo identificable en registros existentes.
* No debe aparecer como proveedor disponible para nuevas asociaciones.
* No debe eliminarse físicamente.

La desactivación tampoco debe modificar las existencias de los productos ni sus movimientos históricos.

**BR-SUP-009 — Conservación de relaciones existentes**

La desactivación de un proveedor no debe eliminar su relación con los productos existentes ni modificar sus cantidades o movimientos de stock.

---

# 11. Pagos a proveedores

Un pago a proveedor representa una salida de dinero realizada por Canarias hacia un proveedor.

Los pagos se registran desde la gestión del proveedor y representan importes efectivamente abonados.

El pago debe registrar como mínimo:

* `supplierId`
* `societyId`
* `staffId`
* `accountId`
* `amount`
* `method`
* `paymentDate`
* `notes`
* `createdAt`

El `accountId` identifica la cuenta financiera desde la cual se realiza el pago.

Cada pago debe quedar identificado de manera independiente y conservar su trazabilidad.

**BR-SUP-010 — Registro de pagos**

Cada pago debe representar un importe efectivamente abonado a un proveedor y conservar la información necesaria para identificar la sociedad, el usuario, la cuenta financiera y el método utilizado.

---

# 12. Registro de pagos

El pago debe estar asociado a un proveedor existente y activo.

El importe debe ser mayor que cero.

El método de pago debe corresponder a los métodos permitidos por el sistema, reutilizando los mismos métodos disponibles para los pagos de clientes.

El pago registra el importe efectivamente abonado al proveedor.

Las observaciones son opcionales y permiten agregar información complementaria sobre la operación.

Para registrar un pago es obligatorio que exista una caja general abierta para la sociedad correspondiente.

El usuario debe seleccionar la cuenta financiera desde la cual se realizará el egreso.

La cuenta seleccionada debe:

* Existir.
* Pertenecer a la misma sociedad.
* Encontrarse activa.
* Ser compatible con el método de pago utilizado.

El sistema no debe permitir registrar pagos sin una caja abierta o sin una cuenta financiera válida.

**BR-SUP-011 — Condiciones para registrar un pago**

El pago debe corresponder a un proveedor existente y activo, tener un importe mayor que cero y utilizar un método de pago permitido.

**BR-SUP-012 — Caja abierta y cuenta financiera**

Para registrar un pago debe existir una caja general abierta para la sociedad y el usuario debe seleccionar una cuenta financiera válida, activa y compatible con el método de pago.

---

# 13. Relación entre pago y proveedor

La relación es:

```text
Supplier
   ↓
SupplierPayment
```

Un proveedor puede tener múltiples pagos.

Cada pago pertenece a un único proveedor.

Los pagos deben conservar la referencia al proveedor al que fueron realizados, incluso si posteriormente este es desactivado o se modifican sus datos comerciales.

**BR-SUP-013 — Relación entre proveedor y pagos**

Un proveedor puede tener múltiples pagos y cada pago debe pertenecer a un único proveedor.

La relación histórica debe conservarse aunque el proveedor sea desactivado o se modifiquen sus datos comerciales.

---

# 14. Pagos y caja

Los pagos realizados a proveedores representan egresos financieros y deben generar su correspondiente movimiento de caja.

La relación debe permitir identificar:

```text
Supplier Payment
       ↓
Cash Movement
```

El movimiento debe registrar el egreso correspondiente al importe efectivamente pagado.

Debe conservarse la relación entre ambas operaciones para poder identificar:

* Qué proveedor recibió el pago.
* Cuánto se pagó.
* Cuándo se pagó.
* Qué método de pago se utilizó.
* Desde qué cuenta financiera se realizó el pago.
* Qué usuario registró la operación.
* Qué movimiento de caja corresponde al pago.

El movimiento debe clasificarse como egreso y mantener la referencia al pago que lo originó.

El movimiento de caja debe utilizar exactamente el mismo `accountId` seleccionado al registrar el pago.

El importe debe descontarse exclusivamente de la cuenta seleccionada. Las demás cuentas de la sociedad no deben verse afectadas.

El registro de un pago no debe generar movimientos de caja duplicados.

El pago, el movimiento de caja y el recibo deben registrarse de manera consistente. Si alguna operación necesaria falla, no debe quedar un pago parcialmente registrado.

**BR-SUP-014 — Generación de movimiento de caja**

Todo pago registrado debe generar un movimiento de caja clasificado como egreso y vinculado al pago que lo originó.

**BR-SUP-015 — Cuenta de origen del egreso**

El movimiento de caja debe utilizar exactamente el mismo `accountId` seleccionado en el pago. El importe debe descontarse exclusivamente de esa cuenta.

**BR-SUP-016 — Consistencia de la operación**

El pago, su movimiento de caja y su recibo deben registrarse de manera consistente, evitando movimientos duplicados o registros parciales.

---

# 15. Selección de cuenta para pagos a proveedores

La operación de pago a proveedores debe permitir seleccionar de qué cuenta financiera se realizará el egreso.

La selección se realiza entre las cuentas creadas para la sociedad, considerando únicamente aquellas que se encuentren activas y sean compatibles con el método de pago.

Reglas de funcionamiento:

* Debe existir una caja general abierta para la sociedad antes de registrar el pago.
* El usuario debe poder identificar y seleccionar la cuenta de origen del dinero.
* Si existe una única cuenta activa compatible con el método de pago, el sistema puede seleccionarla automáticamente.
* Si existen varias cuentas activas compatibles, el usuario debe elegir cuál utilizar.
* Si no existe ninguna cuenta activa compatible, el sistema debe impedir el registro del pago e informar el motivo.
* El sistema no debe seleccionar una cuenta únicamente por ser la última utilizada o por encontrarse activa.
* La cuenta seleccionada debe pertenecer a la misma sociedad que el proveedor y la caja abierta.
* El `accountId` seleccionado debe conservarse en el pago y en su movimiento de caja.

Ejemplo: pago a proveedor por transferencia bancaria.

Administración registra un pago de $150.000 al proveedor ABC y selecciona:

* Proveedor: ABC.
* Importe: $150.000.
* Método: Transferencia.
* Cuenta: Banco Galicia.

El resultado debe ser:

| Cuenta | Antes | Después |
|---|---:|---:|
| Banco Galicia | $850.000 | $700.000 |
| Efectivo | $120.000 | $120.000 |
| Mercado Pago | $230.000 | $230.000 |

El pago queda asociado a Banco Galicia, independientemente de cuál sea la cuenta utilizada en otras operaciones.

El método de pago no determina por sí solo la cuenta financiera. Por ejemplo, una transferencia puede realizarse desde cualquiera de las cuentas bancarias habilitadas para la sociedad.

**BR-SUP-017 — Selección explícita de cuenta**

El usuario debe poder seleccionar la cuenta financiera de origen del pago entre las cuentas activas y compatibles de su sociedad.

Si hay varias cuentas disponibles, la elección corresponde al usuario. Si no existe ninguna cuenta compatible, el pago no puede registrarse.

---

# 16. Recibos de pagos a proveedores

Cada pago registrado a un proveedor debe generar un comprobante asociado a la operación.

La relación debe ser:

```text
SupplierPayment
       ↓
Receipt
```

El recibo debe permitir identificar:

* Número de comprobante.
* Fecha de emisión.
* Proveedor.
* CUIT, cuando esté registrado.
* Importe abonado.
* Método de pago.
* Cuenta financiera utilizada.
* Observaciones, cuando existan.
* Usuario que registró el pago.

El comprobante debe poder consultarse e imprimirse desde el historial de pagos del proveedor.

La relación entre el recibo y el pago debe conservarse para garantizar la trazabilidad.

Un recibo de pago a proveedor representa un comprobante de egreso de dinero de Canarias, por lo que debe distinguirse de los recibos de ingreso generados por pagos de clientes.

No debe generarse más de un recibo para un mismo pago, salvo que exista una operación explícita de reimpresión del comprobante existente.

Si falla la generación o el registro del comprobante, el sistema debe informar el error y evitar dejar la operación en un estado inconsistente.

**BR-SUP-018 — Comprobante de pago**

Cada pago debe contar con un recibo asociado que identifique la operación y permita su consulta e impresión.

**BR-SUP-019 — Unicidad del recibo**

Un mismo pago no debe generar múltiples recibos. La reimpresión debe utilizar el comprobante existente.

---

# 17. Historial de pagos

El sistema debe permitir consultar el historial de pagos realizados a un proveedor.

El historial debe permitir identificar:

* Fecha.
* Importe.
* Método.
* Cuenta financiera utilizada.
* Usuario responsable.
* Observaciones.
* Comprobante asociado.

Desde el historial se debe poder consultar e imprimir el recibo correspondiente a cada pago.

Los pagos históricos no deben modificarse como consecuencia de cambios posteriores en los datos comerciales del proveedor.

El historial debe conservarse aunque el proveedor sea desactivado.

**BR-SUP-020 — Historial de pagos**

El sistema debe conservar y permitir consultar los pagos históricos de cada proveedor, incluyendo sus comprobantes y datos de operación, aunque el proveedor sea desactivado.

---

# 18. Resumen de pagos

El sistema puede proporcionar un resumen de los pagos realizados a un proveedor.

El resumen debe basarse exclusivamente en los pagos registrados.

Puede incluir:

* Cantidad de pagos realizados.
* Total histórico abonado.
* Fecha del último pago.

El total abonado representa dinero efectivamente pagado al proveedor.

**BR-SUP-021 — Resumen de pagos**

El resumen debe reflejar exclusivamente los importes efectivamente abonados al proveedor.

---

# 19. Seguridad

Las operaciones de proveedores y pagos deben respetar:

* Autenticación mediante JWT.
* Autorización por roles.
* Aislamiento por sociedad.

Roles administrativos contemplados:

* `ADMIN`
* `MANAGER`
* `SUPER_ADMIN`

El `societyId` debe provenir del contexto autenticado y no debe confiarse en un valor enviado libremente por el frontend.

Un usuario no debe poder consultar, modificar ni registrar pagos sobre proveedores de otra sociedad.

La validación de caja abierta y de cuenta financiera activa y compatible debe realizarse en el backend, independientemente de las validaciones del frontend.

**BR-SUP-024 — Seguridad y permisos**

Todas las operaciones deben validar autenticación, autorización y pertenencia a la sociedad correspondiente desde el backend. El sistema no debe confiar en el `societyId` enviado por el frontend.

---

# 20. Trazabilidad

Las operaciones relevantes deben conservar información suficiente para determinar:

* Sociedad.
* Proveedor.
* Usuario responsable.
* Fecha.
* Importe.
* Método de pago.
* Cuenta financiera utilizada.
* Recibo asociado.
* Movimiento de caja relacionado.
* Operación realizada.

Los registros históricos no deben perderse por desactivación de proveedores.

Los pagos, recibos y movimientos de caja deben mantener sus relaciones para permitir reconstruir la operación realizada.

**BR-SUP-025 — Trazabilidad histórica**

Las operaciones deben conservar la información necesaria para reconstruir quién realizó cada operación, a qué proveedor correspondió, cuándo se realizó y qué movimientos financieros generó.

---

# 21. Principios del módulo

El módulo debe mantenerse:

* Simple.
* Trazable.
* Orientado al negocio.
* Integrado con productos.
* Integrado con caja.
* Integrado con recibos.

El módulo Supplier administra la información de los proveedores y los pagos realizados.

La gestión de existencias, los movimientos de stock y los pedidos de compra corresponden exclusivamente al flujo del módulo Stock.

No se debe incorporar complejidad contable o de compras que no sea necesaria para el alcance actual.

El sistema debe registrar únicamente operaciones reales: los pagos representan dinero efectivamente abonado.

**BR-SUP-026 — Simplicidad y alcance**

El módulo debe limitarse a la administración de proveedores y al registro de pagos efectivamente realizados, sin incorporar funcionalidades contables o de compras que no formen parte de su alcance.