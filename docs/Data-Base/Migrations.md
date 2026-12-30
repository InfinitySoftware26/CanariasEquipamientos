# Base de datos y migraciones

## Requisitos y configuración local

- Docker Desktop con Compose, Node.js 20 o superior y pnpm 9 o superior.
- Compose usa PostgreSQL `17.6-alpine` y el volumen independiente
  `canarias_postgres17_data_v17`. El volumen antiguo de PostgreSQL 15 no es
  compatible y no debe reutilizarse ni eliminarse sin respaldo y autorización.
- Crear `backend/.env` con `NODE_ENV=development`, `PORT=3001`,
  `FRONTEND_URL=http://localhost:3000`, `DB_HOST=db`, `DB_PORT=5432`,
  `DB_SSL=false`,
  `DB_NAME`, `DB_USER` y `DB_PASS` coherentes con Compose, y claves locales
  `JWT_SECRET` y `JWT_REFRESH_SECRET` de al menos 32 caracteres. También son
  obligatorios `MAIL_HOST`, `MAIL_USER` (email válido) y `MAIL_PASS`;
  `MAIL_PORT` es opcional y por defecto es 587. Para los seeds configurar
  `SEED_SUPERADMIN_NAME`, `SEED_SUPERADMIN_DNI`,
  `SEED_SUPERADMIN_EMAIL` y `SEED_SUPERADMIN_PASSWORD`.
  No compartir archivos de entorno ni credenciales.
- El frontend puede configurar `NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1`
  en `canarias-frontend/.env`. Revisar `docker compose config` para conocer
  los puertos efectivos si existen overrides locales.

Dentro de Compose, el backend se conecta a `db:5432`; desde el host se usa el
puerto publicado por Compose. El script de inicialización de PostgreSQL crea
el esquema `extensions`, instala allí `uuid-ossp` y configura el `search_path`
de `canarias_db` como `"$user", public, extensions`. Solo se ejecuta al crear
un volumen vacío. Para otra base hay que configurar explícitamente esos mismos
requisitos antes de instalar el baseline.

## Procedencia del esquema canónico

El baseline SQL y el manifiesto se derivaron de la exportación de esquema
`canarias_produccion.sql`. El archivo original no se lee al iniciar la
aplicación, instalar el baseline ni ejecutar el verificador: estos utilizan
los artefactos canónicos del repositorio. El manifiesto conserva el nombre y
SHA-256 de la fuente para comprobar su procedencia.

Para una auditoría o regeneración autorizada, solicitar la exportación sin
datos al responsable por un canal seguro y verificar su SHA-256 contra el
manifiesto. Un archivo diferente requiere revisión explícita: no reemplaza
automáticamente el baseline. Guardar la exportación fuera de Git y no
incorporarla al repositorio. Aunque se ignoran varios formatos comunes, los
backups deben conservarse fuera del repositorio.

## Instalación limpia

Desde la raíz, tras configurar los archivos de entorno:

```sh
docker compose up -d --build
docker compose exec backend pnpm run db:install
docker compose exec backend pnpm run db:schema:check
docker compose exec backend pnpm run migration:run
docker compose exec backend pnpm run seed:dev
```

`db:install` solo acepta una base PostgreSQL 17 vacía con los esquemas,
extensiones y `search_path` esperados. Crea el esquema canónico y registra el
baseline. No usarlo para reparar o adoptar una base existente. TypeORM mantiene
`synchronize: false` y las migraciones no se ejecutan al iniciar la API.

### Entorno local aislado junto a PostgreSQL 15

Si ya hay contenedores anteriores usando los puertos habituales, se puede
levantar un entorno paralelo sin detenerlos:

```sh
docker compose -p canarias-pg17-local -f docker-compose.yml -f docker-compose.local-pg17.yml up -d --build
docker compose -p canarias-pg17-local -f docker-compose.yml -f docker-compose.local-pg17.yml exec backend pnpm run db:install
docker compose -p canarias-pg17-local -f docker-compose.yml -f docker-compose.local-pg17.yml exec backend pnpm run db:schema:check
docker compose -p canarias-pg17-local -f docker-compose.yml -f docker-compose.local-pg17.yml exec backend pnpm run migration:run
docker compose -p canarias-pg17-local -f docker-compose.yml -f docker-compose.local-pg17.yml exec backend pnpm run seed:dev
```

Este override publica PostgreSQL en `5434`, la API en `3002` y el frontend en
`3003`; usa un nombre de proyecto y contenedores distintos. Requiere que
`backend/.env` tenga secretos locales de desarrollo y las variables requeridas
por `seed:dev`. El volumen de PostgreSQL 17 es nuevo y separado del volumen
anterior.

El frontend está en `http://localhost:3000` y la API en
`http://localhost:3001/api/v1`; su comprobación está en `/api/v1/health`.
Ver el estado con `docker compose ps` y los logs con
`docker compose logs backend`.

## Verificación y adopción de una base existente

`docker compose exec backend pnpm run db:schema:check` compara la estructura
con el manifiesto canónico en una transacción de solo lectura y muestra las
diferencias, sin modificar datos ni historial. Una migración posterior que
cambie el esquema también producirá diferencias respecto del baseline: el
verificador no representa automáticamente el estado de migraciones futuras.

### Verificador versionado: pendiente

No hay manifiestos para estados posteriores al baseline; no se debe inferir
el esquema esperado desde las entidades ni aceptar automáticamente una
diferencia. La implementación versionada requiere un trabajo independiente:

1. Conservar inmutable el baseline y generar, para cada conjunto de migraciones
   posteriores, un manifiesto nuevo desde una instalación aislada y reproducible.
   Revisar su contenido junto con las migraciones antes de versionarlo.
2. Asociar cada manifiesto con las identidades y el orden exactos de las
   migraciones posteriores, incluyendo verificaciones de integridad de sus
   fuentes. Distinguirlas del historial anterior, que puede estar incompleto
   tras una adopción; no clasificar filas solo por su ID o timestamp.
3. Leer historial y esquema en una misma transacción de solo lectura y
   seleccionar únicamente un manifiesto aprobado que corresponda al estado
   observado; luego comparar el esquema con ese manifiesto. Ante registros
   desconocidos, duplicados, orden incompatible, fuentes cambiadas o
   manifiestos ausentes, informar y detenerse sin reparar ni recurrir
   silenciosamente al baseline.
4. Probar instalación limpia, adopción con historial incompleto, varias
   versiones, migraciones desconocidas y diferencias estructurales. La
   generación y aprobación de estos manifiestos no está implementada.

Si hay diferencias, detenerse y analizarlas; no hay reparación automática.
Para adoptar una base equivalente con historial vacío o incompleto:

1. Identificar y verificar la base de destino. Programar mantenimiento:
   detener escritores y cualquier proceso que pueda ejecutar DDL o migraciones
   durante la verificación y adopción.
2. Obtener un backup de **esa base**, restaurarlo en una base aislada y
   comprobar su recuperación antes de continuar. Conservarlo fuera del
   repositorio y accesible dentro del contenedor backend.
3. Ejecutar `db:schema:check` contra la base de destino y revisar el resultado.
4. Con terminal interactiva, ejecutar:

   ```sh
   docker compose exec backend pnpm run db:baseline:adopt --backup /ruta/en/contenedor/backup.dump --backup-verified --responsible "Responsable"
   ```

5. Leer el historial y la limitación informada, verificar el hash y confirmar
   escribiendo `ADOPT CANONICAL BASELINE`. El comando vuelve a comprobar el
   esquema y registra exclusivamente el baseline mediante TypeORM `fake`.

`--backup-verified` es una declaración del responsable: el comando comprueba
que el archivo exista, no esté vacío y calcula su SHA-256, pero **no restaura
ni verifica el backup por sí mismo**. La equivalencia estructural no demuestra
que el historial histórico esté completo. Se conservan sus registros y no se
inventan los faltantes. La adopción nunca ocurre con `migration:run`.

## Migraciones posteriores

Las migraciones históricas se conservan en `backend/src/database/migrations/legacy/`
y no se ejecutan de nuevo. Agregar migraciones nuevas en
`backend/src/database/migrations/`, con clase y timestamp TypeORM de 13 dígitos
posterior a `1790035200000`. Revisar SQL, dependencias, riesgo de pérdida de
datos y reversión; probar primero en una copia aislada con backup verificado.
Las entidades no cubren todos los objetos del dump, por lo que la generación
automática desde entidades puede proponer cambios no deseados y requiere
revisión completa.

```sh
docker compose exec backend pnpm run migration:run
```

El runner exige el marcador del baseline. No usar `fake` para migraciones
posteriores ni modificar el historial manualmente. El baseline es irreversible;
su `down()` falla deliberadamente. Una reversión posterior debe evaluarse caso
por caso y no sustituye un backup.

## Seeds

Solo en bases de desarrollo, después del baseline y las migraciones:

1. `seed:dev`: sociedad, cinco roles, zona y cliente ficticios. Es transaccional
   y requiere `NODE_ENV=development`. Usa las variables `SEED_SUPERADMIN_*`.
2. `seed:societies` (opcional): cuatro sociedades ficticias y vínculos con el
   superadministrador existente.
3. `seed:products` (opcional): requiere `SEED_SOCIETY_ID` de una sociedad ya
   creada. Ejemplo:

   ```sh
   docker compose exec -e SEED_SOCIETY_ID="<uuid>" backend pnpm run seed:products
   ```

Estos tres seeds se comprobaron dos veces sobre una base local vacía y exigen
`NODE_ENV=development`. Revisar igualmente la base y las variables de conexión
antes de ejecutarlos. `seed` crea solo un superadministrador;
`seed:assign-staff-society` reasigna empleados existentes y
`seed:reset-password` cambia contraseñas: no forman parte del flujo inicial.
`seed:prod` es un comando separado y no se ejecuta en este procedimiento.
