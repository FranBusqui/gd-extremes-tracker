# Extreme Demons Tracker

Página para llevar la cuenta de los extreme demons de Geometry Dash que completaste: intentos, worst fail, enjoyment, fecha, una nota, el link al video y el puesto de cada nivel en la [AREDL](https://aredl.net) y en [Pointercrate](https://pointercrate.com), hoy y cuando lo completaste.

También lleva tus pendientes: los niveles que estás jugando, con tu progreso, y los que quieres pasarte. Y un ranking por calidad, con tus puntajes de gameplay, decoración y canción.

La lista se ordena por la AREDL, que es la dificultad general; un nivel que todavía no tiene rate va en el lugar que le da la Rated+ de Pointercrate. En «Mi dificultad» cada uno ordena sus niveles según su opinión, y se ve en cuáles no coincide. Los niveles que todavía no tienen rate en el juego se pueden agregar activando «Incluir sin rate (Rated+)» en el buscador.

Con una cuenta (Discord) la lista se guarda en el servidor, se pueden importar los niveles que la AREDL ya te reconoce y se tiene un perfil público, donde cualquiera con el enlace ve la lista con el estado de cada récord, la opinión de dificultad, las estadísticas, el ranking por calidad y los pendientes. Sin cuenta, la lista se guarda en el navegador.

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
- Puestos anteriores al 16/8/2022, cuando empieza el historial de la AREDL: se estiman (se ven con «≈») con su primera lista y la fecha en que se verificó cada nivel. Esa lista está en `frontend/src/levels/infrastructure/aredlFirstList.json`.
- Estado de cada récord: los aprobados salen del perfil público de la AREDL. Los pendientes y rechazados solo los ve su dueño, con una API key propia que va directo del navegador a la AREDL y no se guarda. Los estados quedan en la cuenta como estaban ese día, y se ponen al día repitiendo la consulta.
- Top 150 de Pointercrate: su [API](https://pointercrate.com/documentation/demons). El puesto es el de la Demonlist; los niveles que todavía no tienen rate en el juego llevan el de la Rated+ y se marcan así.
- Tiers: los de la NLW vienen con la AREDL; los del top 150, de la planilla pública [Listworthy Extreme Demons](https://docs.google.com/spreadsheets/d/15YvW2rRQKlkNpdFMTaRt9CWefDkng6BSh6xRDXSw9r8). Los colores son los de [nlwgd.ca](https://nlwgd.ca).

## Comprobaciones

```sh
npm test --prefix frontend
npm run build --prefix frontend   # revisa los tipos y compila en frontend/dist/
npm test --prefix backend         # necesita la base encendida; usa un esquema aparte
npm run check --prefix backend    # revisa los tipos
```

## Arquitectura

Dos proyectos, `frontend/` y `backend/`. Dentro de `src/`, cada función tiene su carpeta (un bloque), y cada bloque sigue Clean Architecture por dentro:

```
src/
├── list/
│   ├── domain/           reglas, sin saber de React, HTTP ni SQL
│   ├── application/      lo que se puede hacer, y qué necesita del exterior (ports.ts)
│   ├── infrastructure/   cómo se consigue: APIs, base de datos, navegador
│   └── presentation/     por dónde se usa: pantallas de React o rutas HTTP
├── goals/
│   └── …
```

Un bloque solo tiene las capas que necesita. `main.tsx` y `main.ts` conectan los bloques y arrancan.

| Bloque | Qué es | `frontend/` | `backend/` |
|---|---|---|---|
| `shared` | Lo que usan varios bloques: fechas, HTTP, base de datos, estilos, avisos | sí | sí |
| `levels` | Los niveles de la AREDL y Pointercrate: puestos, historial, tiers y el buscador | sí | |
| `records` | Los récords del usuario en la AREDL | sí | sí |
| `list` | Los niveles completados: tabla, orden, importación y guardado | sí | sí |
| `goals` | Los pendientes. Se guardan junto con la lista, así que su tipo está en `list` y el servidor los trata ahí | sí | |
| `quality` | El ranking por calidad: gameplay, decoración y canción | sí | |
| `stats` | Las estadísticas y el calendario | sí | |
| `backup` | La copia de seguridad | sí | |
| `profile` | El perfil público | sí | sí |
| `account` | La cuenta: Discord, sesión y eliminarla | sí | sí |
| `home` | El menú y la página principal, que junta a los demás | sí | |

Dos reglas, que vigila una prueba en cada proyecto (`architecture.test.ts`):

- **Capas:** `domain` no importa de ninguna otra; `application`, solo de `domain`; `infrastructure` y `presentation`, de las dos, pero nunca una de la otra.
- **Bloques:** están ordenados en esa prueba, y cada uno solo importa de los anteriores. Un bloque nuevo se agrega ahí.

| Quiero cambiar… | Voy a… |
|---|---|
| Dónde entra un nivel nuevo | `frontend/src/list/domain/entries.ts` |
| Cómo se busca o se estima el puesto de una fecha | `frontend/src/levels/domain/levels.ts` |
| Qué pasa al agregar niveles | `frontend/src/list/application/tracker.ts` |
| Qué pasa al importarlos de la AREDL | `frontend/src/list/application/imports.ts` |
| Una columna de la tabla | `frontend/src/list/presentation/EntriesTable.tsx` |
| La opinión de dificultad («Mi dificultad») | `frontend/src/list/presentation/OrderList.tsx` |
| Cómo se pasa de una página a otra sin recargar | `frontend/src/main.tsx` |
| El menú de arriba | `frontend/src/home/presentation/Menu.tsx` y, lo de la cuenta, `frontend/src/account/presentation/AccountMenu.tsx` |
| La barra de progreso de cada nivel | `frontend/src/levels/presentation/ProgressBar.tsx` |
| Los pendientes | `frontend/src/goals/` |
| Cuánto pesa cada puntaje de calidad | `frontend/src/quality/domain/quality.ts` |
| El perfil público | `frontend/src/profile/presentation/ProfilePage.tsx` |
| Las estadísticas o el calendario | `frontend/src/stats/domain/stats.ts` (cuentas) y `frontend/src/stats/presentation/Stats.tsx` (gráficos) |
| Los colores de los tiers de la NLW | `frontend/src/levels/presentation/tiers.ts` |
| De dónde salen los tiers del top 150 | `frontend/src/levels/infrastructure/listworthySheet.ts` |
| Colores y tamaños | `frontend/src/shared/presentation/styles.css` |
| Cómo se sincroniza la lista con el servidor | `frontend/src/list/infrastructure/httpEntries.ts` |
| Una ruta de la API o qué datos acepta | `presentation/routes.ts` del bloque, en `backend/src/` |
| Las consultas a la base | `infrastructure/postgres….ts` del bloque, en `backend/src/` |
| Las tablas | un archivo nuevo en `backend/migrations/`; los ya aplicados no se editan |

Un campo nuevo de la lista se agrega en el bloque `list` de los dos proyectos (`entries.ts`; `list.ts`, `routes.ts` y `postgresLists.ts`), en `backup.ts` del frontend y en una migración.
