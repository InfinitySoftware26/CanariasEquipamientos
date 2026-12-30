# Canarias System — Products API

# Objetivo

Documentar el módulo de productos del sistema.

El módulo será responsable de:

* gestión productos
* precios
* configuración comercial
* proveedores
* control disponibilidad
* identificación de productos devueltos
* historial de ventas por producto
* estadísticas de ventas por producto

---

# Módulo Backend

```text
backend/src/modules/products/
```

El módulo actualmente cuenta con:

* `ProductsController`
* `ProductsService`
* `ProductsRepository`
* `Product` entity
* `CreateProductDto`
* `UpdateProductDto`

---

# Endpoint Base

```http
/api/v1/products
```

---

# Roles Permitidos

| Rol         | Acceso                 |
| ----------- | ---------------------- |
| ADMIN       | Completo               |
| MANAGER     | Completo               |
| SUPER_ADMIN | Completo               |
| SELLER      | Lectura                |
| COLLECTOR   | Acceso según operación |

Los endpoints requieren:

* `JwtAuthGuard`
* `RolesGuard`
* `SocietyGuard`

El `societyId` se obtiene del usuario autenticado.

---

# Estados Producto

| Estado       | Descripción            |
| ------------ | ---------------------- |
| ACTIVE       | Producto disponible    |
| INACTIVE     | Producto desactivado   |
| DISCONTINUED | Producto descontinuado |

El estado `INACTIVE` se utiliza actualmente para la desactivación lógica del producto.

---

# Endpoints

---

# Crear Producto

## Endpoint

```http
POST /products
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Request Actual

```json
{
  "name": "Heladera No Frost",
  "brand": "Samsung",
  "model": "RT32K5730S8",
  "description": "Heladera No Frost",
  "price": 480000,
  "costPrice": 340000,
  "supplierId": "c2d7a1bb-47de-42ad-a0da-3f548be2c510",
  "isReturned": false
}
```

---

# Campos Actuales

| Campo       | Tipo   | Obligatorio |
| ----------- | ------ | ----------- |
| name        | string | Sí          |
| brand       | string | Sí          |
| model       | string | Sí          |
| description | string | No          |
| price       | number | Sí          |
| costPrice   | number | No          |
| supplierId  | UUID/null | No        |
| isReturned  | boolean | No         |

---

# Producto Devuelto

El producto cuenta con `isReturned` para identificarlo como producto devuelto.

Esta propiedad:

* no representa un estado del producto;
* no debe relacionarse con `Promotion`;
* no debe crear una relación nueva con promociones;
* debe permitir que el producto continúe apareciendo en el listado general;
* permitirá utilizarlo posteriormente dentro del plan comercial correspondiente;
* deberá permitir diferenciarlo visualmente en el Frontend.

La propiedad no cambia el estado operativo y no crea relaciones con promociones.

---

# Response Success

Actualmente el servicio retorna la entidad `Product` creada.

No existe actualmente un wrapper obligatorio con:

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "uuid"
  }
}
```

Por lo tanto, la documentación de integración debe utilizar la respuesta real del servicio hasta que se defina formalmente un nuevo contrato.

---

# Obtener Productos

## Endpoint

```http
GET /products
```

---

# Roles

El endpoint está protegido por autenticación y contexto de sociedad.

Actualmente devuelve únicamente productos:

```text
status = ACTIVE
```

y los ordena por:

```text
name ASC
```

---

# Comportamiento Actual

La consulta recibe:

```text
societyId
```

desde el JWT.

El repositorio ejecuta la consulta dentro de la sociedad correspondiente.

---

# Filtros

El controller actual no implementa:

* page
* limit
* category
* status
* supplierId

Por lo tanto, esos query params no deben considerarse rutas o funcionalidades implementadas actualmente.

---

# Obtener Producto

## Endpoint

```http
GET /products/:id
```

---

# Comportamiento

Obtiene un producto mediante su `productId`.

Actualmente devuelve el producto mediante `ProductsService.findById()`.

---

# Actualizar Producto

## Endpoint

```http
PATCH /products/:id
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Request

El endpoint utiliza:

```text
UpdateProductDto
```

que actualmente es un `PartialType(CreateProductDto)`.

Por lo tanto, permite actualizar parcialmente los campos existentes del producto.

---

# Precio Individual

Actualmente el precio puede modificarse mediante:

```http
PATCH /products/:id
```

utilizando:

```json
{
  "price": 520000
}
```

Cada cambio efectivo registra precio anterior, precio nuevo, fecha, usuario,
sociedad y si el cambio fue individual o masivo. La actualización del producto
y el registro de auditoría ocurren dentro de una transacción.

## Historial de Precios

```http
GET /products/:id/price-history
```

Devuelve los cambios del producto de la sociedad autenticada, ordenados desde
el más reciente. La respuesta incluye `previousPrice`, `newPrice`,
`changeType`, `changedBy` y `createdAt`.

---

# Actualización Global de Precios

La operación permite aumentar los productos activos de la sociedad mediante:

```http
PATCH /products/prices/bulk-increase
```

Requiere ADMIN o SUPER_ADMIN y recibe:

```json
{
  "percentage": 10,
  "productIds": [],
  "includeReturned": true
}
```

`percentage` debe ser positivo y admite hasta cuatro decimales. Si `productIds`
está vacío o se omite, alcanza a todos los productos activos; si se envían IDs,
todos deben pertenecer a la sociedad y estar activos. `includeReturned` es
opcional y por defecto es `true`. El backend redondea a dos decimales y rechaza
el lote completo si algún nuevo precio supera el máximo de la columna.
La respuesta indica `updatedCount`. Cambios de precio y sus registros de
auditoría se guardan en una única transacción.

---

# Desactivar Producto

## Endpoint

```http
DELETE /products/:id
```

---

# Roles

* ADMIN
* MANAGER
* SUPER_ADMIN

---

# Comportamiento

El producto no se elimina físicamente.

El servicio actual modifica:

```text
status = INACTIVE
```

y responde:

```http
204 No Content
```

---

# Historial de Ventas del Producto

El historial se obtiene mediante:

```http
GET /products/:id/sales-history?page=1&limit=20&from=2026-01-01&to=2026-01-31
```

La respuesta contiene `items`, `total`, `page` y `limit`. Cada fila informa:

* `saleId` y `saleDate`
* `clientName` y `sellerName`
* `quantity`, `unitPrice` y `subtotal`

El endpoint valida que el producto pertenezca a la sociedad activa y admite
paginación de 1 a 100 registros por página. Las fechas `from` y `to` son
opcionales e inclusivas; `to` en formato `YYYY-MM-DD` comprende todo ese día.
La lectura está permitida para ADMIN, MANAGER, SUPER_ADMIN y SELLER.

La consulta se basa en:

```text
SALE_PRODUCTS
```

con:

* `saleId`
* `productId`
* `quantity`
* `unitPrice`
* `subtotal`
* `customDetails`
* `createdAt`

Los registros se cuentan solo cuando la venta está en estado
`pending_delivery`, `delivered` o `closed`. Se excluyen ventas pendientes de
validación y rechazadas.

---

# Estadísticas de Producto

```http
GET /products/:id/statistics?from=2026-01-01&to=2026-01-31
```

Retorna `productId`, `unitsSold`, `salesCount` y `totalSalesAmount`, calculados
desde las líneas de ventas confirmadas y dentro de la sociedad del usuario.

## Productos Más Vendidos

```http
GET /products/statistics/top-selling?from=2026-01-01&to=2026-01-31&limit=10&includeReturned=false
```

`limit` admite entre 1 y 100 (predeterminado: 10). `includeReturned` es
predeterminado `false`. El ranking se calcula en backend sobre
`SALE_PRODUCTS`, ordena por unidades vendidas y usa el importe como criterio
secundario. Este endpoint y las estadísticas por producto están disponibles
para ADMIN, MANAGER, SUPER_ADMIN y SELLER; COLLECTOR no accede al módulo.

---

# Regla Financiera

La financiación no se asigna directamente al producto.

El producto puede formar parte de las relaciones:

```text
FINANCING_CONFIG_PRODUCTS

FINANCING_PLAN_PRODUCTS

PROMOTION_PRODUCTS
```

cuando las configuraciones correspondientes utilizan asociaciones específicas por producto.

Las configuraciones globales aplican según las reglas definidas en:

```text
docs/Api/Financing.md

docs/Bussines-Rules/Financings.md
```

El producto devuelto no debe crear una relación especial con `Promotion`.

---

# Auditoría

El módulo debe conservar información suficiente para auditar:

* creación del producto;
* modificación de datos;
* cambios de precio;
* cambios de estado;
* identificación como producto devuelto;
* modificaciones realizadas mediante aumentos globales.

El historial de precio está disponible mediante `GET /products/:id/price-history`.

---

# Seguridad

* JWT obligatorio.
* `RolesGuard`.
* `SocietyGuard`.
* Las operaciones de escritura están restringidas a ADMIN, MANAGER y SUPER_ADMIN.
* El `societyId` se obtiene del JWT para las operaciones que ya lo implementan.

---

# Reglas de Eliminación

Los productos utilizados en ventas no deben eliminarse físicamente.

La desactivación debe conservar:

* producto;
* relación con ventas;
* cantidad vendida;
* precio histórico;
* información de la operación.

---

# Escalabilidad Futura

El módulo queda preparado para:

* historial de precios;
* aumentos globales;
* estadísticas de productos vendidos;
* promociones;
* variantes;
* imágenes;
* ecommerce;
* catálogo mobile.

---

# Estado

El backend y la vista de Productos incluyen identificación de producto
devuelto, asociación de proveedor, auditoría y aumento global de precios,
historial de ventas, estadísticas por producto y ranking de más vendidos. El
módulo de stock no está expuesto por el backend.
