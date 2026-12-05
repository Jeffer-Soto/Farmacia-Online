# Farmatica — Frontend

Aplicación web Angular standalone para la tienda de Farmatica y las operaciones internas de la farmacia.

## Requisitos

- Node.js compatible con Angular CLI 22.
- API NestJS iniciada en `http://localhost:3000/api/v1`.
- Base SQL Server disponible para los módulos conectados.

## Iniciar en desarrollo

```powershell
npm install
npm start
```

La aplicación queda en `http://localhost:4200`. El backend permite ese origen mediante `CORS_ORIGINS` en `backend/.env.example`.

## Secciones

- **Tienda:** catálogo con búsqueda y filtros, detalle del producto, disponibilidad, carrito, checkout y confirmación.
- **Cuenta Cliente:** registro, inicio/cierre de sesión, perfil, direcciones e historial de pedidos.
- **Panel de operaciones:** catálogo, categorías y marcas, lotes, alertas, ajustes y pedidos para Administrador/Dependiente.
- **Farmacéutico:** cola de recetas pendientes y aprobación/rechazo.
- **Navegación:** componentes standalone y carga diferida de páginas; HttpClient añade el token Bearer y renueva la sesión cuando vence el access token.

El checkout usa los métodos de pago simulados que ofrece el backend. Para una compilación desplegada, configure `API_URL` en `src/app/core/api.ts` con la URL de la API correspondiente.

## Compilar

```powershell
npm run build
```

Las secciones de clientes/usuarios internos, proveedores y reportes muestran su estado de integración. Esas operaciones requieren endpoints de backend que aún no forman parte de los módulos implementados.
