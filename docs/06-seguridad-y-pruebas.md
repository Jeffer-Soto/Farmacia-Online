# Fase 6 — Seguridad y verificación

## Controles aplicados

- La API valida DTOs globalmente, descarta propiedades no declaradas y transforma tipos de forma explícita.
- Los endpoints privados exigen JWT de acceso vigente y vuelven a consultar en SQL Server el estado actual de la cuenta y el rol.
- Los guards separan autenticación de autorización por roles. Las acciones administrativas sensibles se limitan al Administrador.
- Las contraseñas se almacenan mediante `PasswordHasher`; los refresh tokens rotan y se persisten como hash SHA-256.
- El login, registro y refresh tienen límites de solicitudes. Helmet agrega cabeceras HTTP y CORS solo acepta orígenes HTTP/HTTPS explícitos.
- La interfaz comparte una sola solicitud de refresh para las respuestas 401 simultáneas, evitando reutilizar accidentalmente un token rotatorio.
- Las escrituras de ventas, pedidos, inventario, usuarios y proveedores mantienen sus transacciones y registros de auditoría.

## Verificaciones

Desde `backend`:

```powershell
npm run build
npm run lint
npm test -- --runInBand
```

Desde `frontend`:

```powershell
npx ngc -p tsconfig.app.json --noEmit
npx tsc --noEmit -p tsconfig.app.json
npm test -- --watch=false
npm run build
```

Las pruebas unitarias de backend no necesitan una conexión real a SQL Server. Las pruebas de extremo a extremo con `AppModule` sí requieren variables de entorno y una instancia SQL Server disponible. Las comprobaciones con `ngc` y `tsc` revisan tipos y plantillas; `npm run build` además debe empaquetar la aplicación antes de una entrega.

### Resultado de esta ejecución

- Backend: compilación exitosa, lint sin avisos y 11 suites / 25 pruebas unitarias aprobadas.
- Frontend: `ngc` y `tsc` exitosos para la aplicación y las pruebas.
- `npm run build` y `npm test -- --watch=false` de Angular no pudieron iniciar `esbuild` y reportaron `spawn EPERM` en este entorno.
- Las pruebas e2e no se ejecutaron porque requieren SQL Server y variables locales configuradas.

## Límites de esta revisión

Esta fase no equivale a una prueba de penetración ni valida la configuración de producción de SQL Server. Los métodos de pago permanecen simulados y el almacenamiento privado de recetas requiere configurar un proveedor. El empaquetado Angular y las pruebas que usan el builder deben ejecutarse en un entorno que permita iniciar el proceso nativo `esbuild`.
