# GD Extremes Tracker

Página para llevar la cuenta de los extreme demons de Geometry Dash que completaste: intentos, worst fail, enjoyment, fecha, una nota, el link al video, tu lista personal y el puesto de cada nivel en la [AREDL](https://aredl.net) y en [Pointercrate](https://pointercrate.com), hoy y cuando lo completaste.

También lleva tus pendientes: los niveles que estás jugando, con tu progreso, y los que quieres pasarte. No se ven en el perfil público.

Con una cuenta (Discord) la lista se guarda en el servidor, se pueden importar los niveles que la AREDL ya te reconoce y se puede publicar un perfil. Sin cuenta, la lista se guarda en el navegador.

## Puesta en marcha

Necesita [Node.js](https://nodejs.org) 24 o posterior y [Docker](https://www.docker.com).

La primera vez:

```sh
cp backend/.env.example backend/.env    # y completar los datos de Discord
npm install --prefix backend
npm install --prefix frontend
```

Los datos de Discord salen de [discord.com/developers/applications](https://discord.com/developers/applications): **New Application** → **OAuth2**. Ahí se copian el *Client ID* y el *Client Secret*, y en **Redirects** se agrega `http://localhost:5173/api/auth/discord/callback`. El archivo `.env` no se sube a Git.

Cada vez:

```sh
docker compose up -d              # base de datos
npm run dev --prefix backend      # servidor, en una terminal
npm run dev --prefix frontend     # página, en otra: http://localhost:5173
```

`docker compose down` apaga la base y conserva los datos. Con `-v` **los borra**.

## De dónde salen los datos

- Puestos, historial y niveles completados: API de la [AREDL](https://api.aredl.net/v2/docs).
- Puestos anteriores al 16/8/2022, cuando empieza el historial de la AREDL: se estiman (se ven con «≈») con su primera lista y la fecha en que se verificó cada nivel. Esa lista está en `frontend/src/infrastructure/aredlFirstList.json`.
- Estado de cada récord: los aprobados salen del perfil público de la AREDL. Los pendientes y rechazados solo los ve su dueño, con una API key propia que va directo del navegador a la AREDL y no se guarda.
- Top 150 de Pointercrate: su [API](https://pointercrate.com/documentation/demons).
- Tiers: los de la NLW vienen con la AREDL; los del top 150, de la planilla pública [Listworthy Extreme Demons](https://docs.google.com/spreadsheets/d/15YvW2rRQKlkNpdFMTaRt9CWefDkng6BSh6xRDXSw9r8). Los colores son los de [nlwgd.ca](https://nlwgd.ca).

## Comprobaciones

```sh
npm test --prefix frontend
npm run build --prefix frontend   # revisa los tipos y compila en frontend/dist/
npm test --prefix backend         # necesita la base encendida; usa un esquema aparte
npm run check --prefix backend    # revisa los tipos
```

## Arquitectura

Dos proyectos, `frontend/` y `backend/`, y cada uno sigue Clean Architecture por dentro. Una prueba (`architecture.test.ts`) falla si una capa importa de otra que no le corresponde.

| Capa | En `frontend/src/` | En `backend/src/` | Puede importar de |
|---|---|---|---|
| `domain/` | Reglas de la lista: orden, búsqueda, puesto en una fecha | Qué es un usuario y su lista | nada |
| `application/` | Lo que se puede hacer (`tracker.ts`) y lo que necesita del exterior (`ports.ts`) | Cuentas, sesiones y perfiles (`accounts.ts`), y `ports.ts` | `domain` |
| `infrastructure/` | APIs, servidor propio y `localStorage` | PostgreSQL, Discord y la AREDL | `domain`, `application` |
| `ui/` / `http/` | Componentes de React, textos y estilos | Rutas, cookies y validación | `domain`, `application` |

`main.tsx` y `main.ts` conectan las capas y arrancan.

| Quiero cambiar… | Voy a… |
|---|---|
| Dónde entra un nivel nuevo, o cómo se busca el puesto de una fecha | `frontend/src/domain/entries.ts` |
| Qué pasa al agregar o importar niveles | `frontend/src/application/tracker.ts` |
| La página para ordenar la lista | `frontend/src/ui/OrderPage.tsx` |
| Los pendientes | `frontend/src/domain/goals.ts` (reglas) y `frontend/src/ui/GoalsPage.tsx` (página) |
| Una columna de la tabla | `frontend/src/ui/components/EntriesTable.tsx` |
| El perfil público | `frontend/src/ui/ProfilePage.tsx` |
| Las estadísticas | `frontend/src/domain/stats.ts` (cuentas) y `frontend/src/ui/components/Stats.tsx` (gráficos); la página es `StatsPage.tsx` |
| Los colores de los tiers de la NLW | `frontend/src/ui/tiers.ts` |
| De dónde salen los tiers del top 150 | `frontend/src/infrastructure/listworthySheet.ts` |
| Colores y tamaños | `frontend/src/ui/styles.css` |
| Cómo se sincroniza la lista con el servidor | `frontend/src/infrastructure/httpEntries.ts` |
| Una ruta de la API o qué datos acepta | `backend/src/http/app.ts` |
| Las consultas a la base | `backend/src/infrastructure/postgres.ts` |
| Las tablas | un archivo nuevo en `backend/migrations/`; los ya aplicados no se editan |

Un campo nuevo de la lista se agrega en los dos `domain/`, en el esquema de `app.ts`, en `postgres.ts`, en una migración, y en `backup.ts`, `tracker.ts`, `httpEntries.ts` y `localStorageEntries.ts` del frontend.
