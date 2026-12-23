# GD Extremes Tracker

Página para llevar la cuenta de los extreme demons de Geometry Dash que completaste: intentos, enjoyment, fecha, tu lista personal y el puesto de cada nivel en la [AREDL](https://aredl.net) y en [Pointercrate](https://pointercrate.com), hoy y cuando lo completaste.

## Uso

Necesita [Node.js](https://nodejs.org) 22 o posterior.

```sh
npm install
npm run dev      # abre la página en http://localhost:5173
npm test         # pruebas
npm run build    # versión para publicar, en dist/
```

## Datos

- La lista se guarda en el `localStorage` del navegador, separada por dirección. «Guardar copia» y «Cargar copia» sirven de respaldo y para pasarla a otro navegador o dirección.
- Los puestos se piden a las APIs públicas de la AREDL y Pointercrate al abrir la página y cada 15 minutos.

## Estructura

- `src/lib/`: lógica de la lista, guardado y APIs.
- `src/components/`: formulario, buscador de niveles, tabla y copias.

Hecho con React, TypeScript y Vite.
