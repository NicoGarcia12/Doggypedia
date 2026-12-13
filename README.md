# Doggypedia

SPA para explorar razas de perros. Combina las razas de [TheDogAPI](https://thedogapi.com) con las que crea cada usuario, guardadas en PostgreSQL.

Nació como proyecto individual del bootcamp Henry.

## Demo

- App: https://doggypedia-pi.vercel.app (front en Vercel)
- API: https://doggypedia.onrender.com (Render)

> **La primera carga puede tardar cerca de un minuto.** La API está en el plan gratis de Render, que la duerme cuando no recibe tráfico; el primer pedido la despierta.

![Home de Doggypedia: grilla de tarjetas de razas con foto, temperamentos y peso, con paginación, filtros por temperamento y origen, orden y búsqueda por nombre](docs/screenshots/home.png)

## Qué se puede hacer

- Ver todas las razas en un listado paginado de a 8.
- Filtrar por temperamento y por origen (`API` = TheDogAPI, `BD` = creadas en la base). Los dos filtros se combinan.
- Ordenar alfabéticamente (A-Z, Z-A) o por peso (ascendente o descendente).
- Buscar por nombre mientras escribís.
- Ver el detalle de una raza: imagen, altura, peso, temperamentos y esperanza de vida.
- Crear una raza con un formulario que valida nombre, URL de imagen, rangos de altura, peso y años de vida, y al menos un temperamento. La API vuelve a validar el body antes de guardarlo.

## Stack

| Capa   | Tecnologías                                                                        |
| ------ | ---------------------------------------------------------------------------------- |
| Front  | React 18, Redux + redux-thunk, React Router 6, CSS Modules, Create React App, axios |
| Back   | Node, Express 4, Sequelize 6, PostgreSQL                                           |
| Tests  | API: mocha + chai + supertest. Cliente: Jest + React Testing Library               |
| Deploy | Vercel (front) + Render (API)                                                      |
| CI     | GitHub Actions                                                                     |

El repo tiene dos proyectos independientes: `api/` y `client/`.

## API

| Método | Ruta                | Qué hace                                                                                                                                                       |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/dogs`             | Todas las razas: TheDogAPI + base de datos.                                                                                                                    |
| GET    | `/dogs?name=texto`  | Razas cuyo nombre contiene `texto`, en las dos fuentes. 404 si no hay ninguna.                                                                                 |
| GET    | `/dogs/:id`         | Detalle de una raza. ID entero = TheDogAPI; UUID = base de datos. 404 si el ID no existe; 400 si no es entero ni UUID.                                         |
| POST   | `/dogs`             | Crea una raza. Body JSON: `name`, `image` (URL http/https), `height_min`, `height_max`, `weight_min`, `weight_max`, `anios_min`, `anios_max`, `temperaments` (array de nombres). 400 si el body es inválido; 409 si el nombre ya existe; 413 si el body supera 100 KB. |
| GET    | `/temperaments`     | Nombres de todos los temperamentos. Los toma de TheDogAPI y los guarda en la base.                                                                             |

## Cómo levantarlo en local

### Requisitos

- Node 22 o superior (con npm).
- PostgreSQL con una base vacía para la app.
- Una API key de [TheDogAPI](https://thedogapi.com).

### API

```bash
cd api
npm ci
```

Creá `api/.env` con tus valores:

```dotenv
DB_URL=postgres://postgres:postgres@localhost:5432/dogs
API_KEY=tu_api_key_de_thedogapi
PORT=3001
```

`PORT` es opcional (por defecto, 3001). Después:

```bash
npm start
```

Al arrancar, Sequelize crea las tablas que falten en la base de `DB_URL`.

### Cliente

```bash
cd client
npm ci
npm start
```

Abre en `http://localhost:3000`. La URL de la API sale de `REACT_APP_API_URL`, que en local ya viene definida en [`client/.env.development`](client/.env.development) (`http://localhost:3001`); la referencia está en [`client/.env.example`](client/.env.example).

CORS solo acepta `http://localhost:3000` (además de la demo), así que el cliente tiene que correr en ese puerto.

## Tests

`npm test` termina solo, sin modo watch, tanto en `api/` como en `client/`.

Los tests de la API usan su propia base, definida en `TEST_DB_URL`. Abortan con un mensaje claro si `TEST_DB_URL` no está definida o si apunta a la misma base que `DB_URL` (compara host, puerto y nombre de base). Si pasa el chequeo, los tests corren con `TEST_DB_URL` como `DB_URL`.

Postgres de tests con Docker:

```bash
docker run --name doggypedia-test-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=dogs_test -p 5433:5432 -d postgres:16
```

Correr los tests de la API en bash:

```bash
cd api
TEST_DB_URL=postgres://postgres:postgres@localhost:5433/dogs_test npm test
```

En PowerShell:

```powershell
cd api
$env:TEST_DB_URL = "postgres://postgres:postgres@localhost:5433/dogs_test"
npm test
```

Tests del cliente:

```bash
cd client
npm test
```

### CI

El workflow [`CI`](.github/workflows/ci.yml) compila y prueba `api/` y `client/` en cada pull request y en cada push a `develop`, y falla si algo se rompe.

## Releases

Cómo se versiona y publica: [RELEASING.md](RELEASING.md).

## Autor

Nicolás García — [github.com/NicoGarcia12](https://github.com/NicoGarcia12)
