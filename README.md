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
   - `GET /countries/FRA` → Debe responder `source: "api"` y persistir en BD.

2. Consultar el mismo país nuevamente:
   - `GET /countries/FRA` → Debe responder `source: "cache"`.

3. Crear un plan de viaje (país cacheado o no):
   - `POST /travel-plans` con `countryCode: "FRA"` → Debe crear el plan; si el país no existía, se crea automáticamente vía módulo de países.

## Notas

- Si PowerShell bloquea `npm`, usa `npm.cmd` como en los ejemplos.
