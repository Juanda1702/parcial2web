# API de Planificación de Viajes (NestJS)

Backend en NestJS con dos módulos: Countries (caché local con datos de RestCountries) y TravelPlans (planes de viaje asociados a un país). Incluye validación de DTOs, provider externo desacoplado y persistencia con TypeORM + SQLite.

## Requisitos

- Node.js 18+
- No requiere instalar base de datos (se usa SQLite embebido)

## Cómo ejecutar

```bash
# 1) Instalar dependencias (en PowerShell usar npm.cmd):
npm install
npm.cmd install

# 2) Ejecutar en modo desarrollo (watch):
npm run start:dev
npm.cmd run start:dev

# 3) La API corre en:
# http://localhost:3000
```

Base de datos: Se crea automáticamente un archivo `db.sqlite` en la raíz del proyecto. TypeORM está configurado con `synchronize: true` para fines académicos.

## Módulos y propósito

- Countries: Gestiona países con caché local; primero busca en BD, si no existe consulta RestCountries y persiste lo mínimo necesario.
- TravelPlans: Crea y consulta planes de viaje asociados a un país (por código alpha-3).

## Provider externo (RestCountries)

- Contrato: `CountriesInfoProvider` (`src/external/countries-info.provider.ts`).
- Implementación: `RestCountriesProvider` (`src/external/restcountries.provider.ts`), consume `https://restcountries.com/v3.1/alpha/{code}?fields=cca3,name,region,subregion,capital,population,flags` con axios y retorna sólo los campos utilizados.
- Inyección: Se registra con el token `COUNTRIES_INFO_PROVIDER` en `CountriesModule`.

## Modelo de datos

Country (`src/countries/entities/country.entity.ts`):

- `alpha3Code` (pk, string, 3)
- `name` (string)
- `region` (string|null)
- `subregion` (string|null)
- `capital` (string|null)
- `population` (number|null)
- `flagUrl` (string|null)
- `createdAt`, `updatedAt` (auto)

TravelPlan (`src/travel-plans/entities/travel-plan.entity.ts`):

- `id` (uuid)
- `countryCode` (string, 3)
- `country` (relación ManyToOne -> Country por `alpha3Code`)
- `title` (string)
- `startDate`, `endDate` (date)
- `notes` (text|null)
- `createdAt` (auto)

## Endpoints

Countries

- `GET /countries` → Lista todos los países en caché (BD).
- `GET /countries/:code` → Busca en BD; si no existe, consulta RestCountries, guarda y responde. Respuesta incluye `source: 'cache' | 'api'`.

TravelPlans

- `POST /travel-plans` → Crea un plan de viaje. Body (JSON):

  ```json
  {
    "countryCode": "COL",
    "title": "Vacaciones en Colombia",
    "startDate": "2025-12-20",
    "endDate": "2025-12-28",
    "notes": "Cartagena y Medellín"
  }
  ```

  - Valida DTO; si el país no está en caché, lo obtiene a través del módulo de países.
  - Respuesta incluye `countrySource` indicando si fue caché o API.

- `GET /travel-plans` → Lista todos los planes.
- `GET /travel-plans/:id` → Obtiene un plan por id.

## Validación

Validación global con `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) en `src/main.ts`. El DTO `CreateTravelPlanDto` valida `countryCode` (3 letras), `title`, fechas ISO, y `notes` opcional.

## Pruebas sugeridas

1. Consultar un país no cacheado:
   - `/countries/COL` → Debe responder `source: "api"` y persistir en BD.

2. Consultar el mismo país nuevamente:
   - `/countries/COL` → Debe responder `source: "cache"`.

3. Crear un plan de viaje (país cacheado o no):
   - `/travel-plans -H "Content-Type: application/json" -d "{\"countryCode\":\"COL\",\"title\":\"Ruta Cafetera\",\"startDate\":\"2025-12-10\",\"endDate\":\"2025-12-20\",\"notes\":\"Manizales y Armenia\"}"` → Debe crear el plan; si el país no existía, se crea automáticamente vía módulo de países.

## Notas

- Si PowerShell bloquea `npm`, usa `npm.cmd` como en los ejemplos.

---

## Ampliación del Parcial/Extensión API

Se añadio un endpoint protegido para eliminar países de la caché: `DELETE /countries/:alpha3Code`. La operación elimina únicamente si el país existe en la base local y no tiene planes de viaje asociados. Si hay planes asociados, se responde error de conflicto. También se agrego un guard de autorización por header que restringe el uso del endpoint de borrado a peticiones con token válido. Y por último, se añadio un middleware de logging aplicado a `/countries` y `/travel-plans` que registra método, ruta, código de estado y tiempo total de procesamiento por petición.

### Endpoint protegido: `DELETE /countries/:alpha3Code`

Este endpoint permite eliminar manualmente un país previamente cacheado, garantizando que no se rompa la integridad de los planes de viaje. Se invoca como `DELETE /countries/:alpha3Code` y exige el header `x-auth-token` con un token válido. Antes de borrar, el servicio verifica que el país exista en la base local y que no tenga planes asociados. Según la validación puede devolver: `200 OK` con `{ deleted: true, code: "XXX" }`, `401` si falta el header, `403` si el token no coincide, `404` si el país no está cacheado y `409` si existen planes de viaje relacionados.

La implementación se concentra en el controlador `src/countries/countries.controller.ts` y en el método `deleteFromCache` del servicio `src/countries/countries.service.ts`, donde se realizan las comprobaciones de existencia y el conteo de planes (`TravelPlan`). El módulo `CountriesModule` provee acceso al repositorio de `TravelPlan` para ejecutar el conteo sin romper la modularidad.

Validación rápida (CMD en Windows, usando curl de Git Bash o equivalente):

```bash
# Intentar borrar sin token → 401
curl -X DELETE http://localhost:3000/countries/FRA

# Intentar borrar con token inválido → 403
curl -X DELETE http://localhost:3000/countries/FRA -H "x-auth-token: invalido"

# Configurar token por defecto y borrar (si no hay planes asociados) → 200
curl -X DELETE http://localhost:3000/countries/FRA -H "x-auth-token: parcial2-token"
```

Si hay planes asociados al país, la API responderá `409 Conflict` e impedirá el borrado.

### Guard de autorización

El guard creado se encuentra en `src/guards/api-token.guard.ts` y encapsula la lógica de autorización basada en un token simple transmitido mediante el header `x-auth-token`. Durante la fase de ejecución de la petición, toma el valor del header y lo compara contra `process.env.API_TOKEN` (o el valor por defecto `parcial2-token`). Si el header está ausente arroja `UnauthorizedException` (401); si el valor no coincide genera `ForbiddenException` (403); sólo cuando pasa estas validaciones permite que el flujo ingrese al handler de borrado. De esta forma el guard se mantiene aislado, reutilizable y aplicado únicamente al endpoint sensible, sin afectar el resto de las operaciones de lectura o creación.

Validación rápida (CMD en Windows, usando curl de Git Bash o equivalente):

```bash
curl -X DELETE http://localhost:3000/countries/FRA -H "x-auth-token: mi-token-seguro"
```

### Middleware de logging

El middleware se ubicó en `src/common/middleware/logging.middleware.ts` y se ejecuta para cada petición dirigida a las rutas del dominio funcional (`/countries` y `/travel-plans`). Envuelve el ciclo de vida de la solicitud midiendo el tiempo con `process.hrtime.bigint()` y al finalizar (`res.on('finish')`) emite una línea de log con el formato `<METHOD> <RUTA> -> <STATUS> (<TIEMPO> ms)`.

Ejemplo de salida en consola:

```
GET /countries -> 200 (3.4 ms)
POST /travel-plans -> 201 (12.8 ms)
DELETE /countries/FRA -> 409 (2.1 ms)
```
