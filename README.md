# GD Extremes Tracker

Página para llevar la cuenta de los extreme demons de Geometry Dash que completaste: intentos, enjoyment, fecha, tu lista personal y el puesto de cada nivel en la [AREDL](https://aredl.net) y en [Pointercrate](https://pointercrate.com), hoy y cuando lo completaste.

## Uso

Necesita [Node.js](https://nodejs.org) 22 o posterior.

```sh
cd frontend
npm install
npm run dev      # abre la página en http://localhost:5173
npm test         # pruebas
npm run build    # versión para publicar, en frontend/dist/
```

## Datos

- La lista se guarda en el `localStorage` del navegador, separada por dirección. «Guardar copia» y «Cargar copia» sirven de respaldo y para pasarla a otro navegador o dirección.
- Los puestos se piden a las APIs públicas de la AREDL y Pointercrate al abrir la página y cada 15 minutos.

## Arquitectura

La página está en `frontend/`; las rutas de abajo parten de ahí. Sigue Clean Architecture: cada capa solo importa de las que están permitidas, y `src/architecture.test.ts` lo comprueba.

| Carpeta | Qué contiene | Puede importar de |
|---|---|---|
| `src/domain/` | Qué es un nivel completado y las reglas de la lista. | nada |
| `src/application/` | Lo que se puede hacer (`tracker.ts`), las copias y lo que se necesita del exterior (`ports.ts`). | `domain` |
| `src/infrastructure/` | Las APIs de la AREDL y Pointercrate, y el guardado en el navegador. | `domain`, `application` |
| `src/ui/` | Lo que se ve: componentes de React, textos y estilos. | `domain`, `application` |

`src/main.tsx` conecta las capas y arranca la página.

| Quiero cambiar… | Voy a… |
|---|---|
| Dónde entra un nivel nuevo, o cómo se busca el puesto de una fecha | `src/domain/entries.ts` |
| Qué pasa al agregar, mover o quitar un nivel | `src/application/tracker.ts` |
| El formato de las copias | `src/application/backup.ts` |
| Una API que cambió | `src/infrastructure/httpLevelSource.ts` |
| Dónde se guarda la lista | `src/infrastructure/localStorageEntries.ts` |
| Una columna de la tabla | `src/ui/components/EntriesTable.tsx` |
| Colores y tamaños | `src/ui/styles.css` |

Hecho con React, TypeScript y Vite.
