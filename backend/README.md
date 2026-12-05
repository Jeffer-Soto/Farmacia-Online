# Backend Farmatica

API REST en NestJS 12, TypeScript y TypeORM, conectada al esquema SQL Server `farmacia_online`.

## Configuración local

1. Ejecute [`../sql/farmacia_online.sql`](../sql/farmacia_online.sql) desde SSMS 20 contra una instancia SQL Server vacía.
2. Ejecute [`../sql/crear_login_aplicacion.sql`](../sql/crear_login_aplicacion.sql) como administrador, después de cambiar su clave temporal. Este crea el login de ejecución con permisos de lectura y escritura.
3. En `backend`, copie `.env.example` como `.env` y configure la instancia, puerto, credenciales SQL, secretos JWT y el origen CORS. Los secretos deben ser distintos y tener al menos 32 bytes; la aplicación rechaza los valores de ejemplo.
4. Instale dependencias con `npm install` y ejecute `npm run start:dev`.

El DDL completo ya incluye las columnas actuales, así que no necesita migraciones en una base nueva creada con ese script. Si actualiza una base anterior, ejecute `npm run migration:run` con un usuario temporal con permisos DDL y vuelva después al login restringido de la aplicación. Para crear el primer administrador, registre una cuenta por la tienda y ejecute [`../sql/promover_primer_administrador.sql`](../sql/promover_primer_administrador.sql) indicando ese correo.

La API escucha en `http://localhost:3000/api/v1`. Swagger se sirve en `http://localhost:3000/api/docs`.

### Módulos implementados hasta ahora

- **Auth:** registro de clientes, login/logout, access JWT de 15 minutos, refresh JWT rotatorio persistido como SHA-256 en `sesiones`, y registro de intentos en `ingresos_sesion`.
- **Users:** consulta y actualización del perfil autenticado.
- **Administración:** altas, búsqueda y actualización controlada de empleados/usuarios y clientes; suspensión de cuentas revoca sus sesiones activas.
- **Catalog:** consulta pública paginada, búsqueda/filtros, productos, categorías y marcas.
- **Inventory:** lotes, vencimientos, alertas por stock mínimo y ajustes auditados.
- **Suppliers:** gestión de proveedores y asociación de productos, con auditoría.
- **Cart / Orders:** carrito por cliente, direcciones, checkout transaccional con asignación FEFO de lotes, pagos simulados, entregas, cancelaciones compensadas por movimientos y consulta de pedidos.
- **Sales POS:** registro de ventas presenciales con cliente opcional, empleado, pagos simulados, asignación FEFO, descuento de inventario y anulación compensada.
- **Reports:** resumen de ventas por día/rango e inventario con filtros, vencimientos y stock bajo.
- **Prescriptions:** registro de referencia privada de receta, cola de revisión farmacéutica y aprobación/rechazo con actualización del pedido.
- **Seguridad transversal:** validación global de DTOs, CORS por lista permitida, Helmet, rate limiting en autenticación y guards JWT/roles.

Los controles y el alcance de verificación de la fase 6 están descritos en [`../docs/06-seguridad-y-pruebas.md`](../docs/06-seguridad-y-pruebas.md).

| Método | Ruta | Acceso |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Público; crea solo cuentas Cliente |
| `POST` | `/api/v1/auth/login` | Público; devuelve access/refresh token |
| `POST` | `/api/v1/auth/refresh` | Público con refresh token rotatorio |
| `POST` | `/api/v1/auth/logout` | Público; revoca el refresh token enviado |
| `GET` | `/api/v1/users/me` | Bearer access token |
| `PATCH` | `/api/v1/users/me` | Bearer access token |
| `GET` | `/api/v1/admin/users` | Administrador o dependiente; filtros por rol, estado y búsqueda |
| `POST/PATCH` | `/api/v1/admin/users` | Solo administrador; alta y gestión de cuentas |
| `GET/PATCH` | `/api/v1/admin/customers` | Administrador o dependiente; gestión de clientes |
| `GET` | `/api/v1/catalog/products` | Público; búsqueda y filtros paginados |
| `GET` | `/api/v1/catalog/products/:id` | Público |
| `GET` | `/api/v1/catalog/categories` | Público |
| `GET` | `/api/v1/catalog/brands` | Público |
| `POST/PATCH/DELETE` | `/api/v1/admin/catalog/...` | Administrador o dependiente |
| `GET` | `/api/v1/admin/inventory/lots` | Administrador o dependiente |
| `GET` | `/api/v1/admin/inventory/alerts` | Administrador o dependiente |
| `POST` | `/api/v1/admin/inventory/lots` | Administrador o dependiente |
| `POST` | `/api/v1/admin/inventory/adjustments` | Administrador o dependiente |
| `GET/POST` | `/api/v1/addresses` | Cliente autenticado; direcciones propias |
| `PATCH/DELETE` | `/api/v1/addresses/:id` | Cliente autenticado; direcciones propias |
| `GET` | `/api/v1/cart` | Cliente autenticado |
| `POST` | `/api/v1/cart/items` | Cliente autenticado |
| `PATCH/DELETE` | `/api/v1/cart/items/:id` | Cliente autenticado; artículos propios |
| `POST` | `/api/v1/orders/checkout` | Cliente autenticado |
| `GET` | `/api/v1/orders/mine`, `/api/v1/orders/:id` | Cliente autenticado; pedidos propios |
| `POST` | `/api/v1/orders/:id/cancel`, `/api/v1/orders/:id/prescriptions` | Cliente autenticado; pedidos propios |
| `GET` | `/api/v1/admin/orders` | Administrador o dependiente |
| `PATCH/POST` | `/api/v1/admin/orders/:id/status`, `/api/v1/admin/orders/:id/cancel` | Administrador o dependiente |
| `GET` | `/api/v1/admin/orders/prescriptions/pending` | Farmacéutico |
| `PATCH` | `/api/v1/admin/orders/:orderId/prescriptions/:prescriptionId/review` | Farmacéutico |
| `GET/POST` | `/api/v1/admin/suppliers` | Administrador o dependiente |
| `PATCH/DELETE` | `/api/v1/admin/suppliers/:id` | Administrador o dependiente; desactivación lógica |
| `GET/PUT/DELETE` | `/api/v1/admin/suppliers/:id/products/:productId` | Administrador o dependiente; asociación de productos |
| `GET/POST` | `/api/v1/admin/sales` | Administrador o dependiente; listado y registro de venta POS |
| `GET` | `/api/v1/admin/sales/:id` | Administrador o dependiente |
| `POST` | `/api/v1/admin/sales/:id/cancel` | Administrador o dependiente; anulación auditada y devolución al inventario |
| `GET` | `/api/v1/admin/reports/sales/daily?fecha=AAAA-MM-DD` | Administrador o dependiente |
| `GET` | `/api/v1/admin/reports/sales?desde=...&hasta=...` | Administrador o dependiente |
| `GET` | `/api/v1/admin/reports/inventory` | Administrador o dependiente; filtros y paginación |

```powershell
npm run build
npm test -- --runInBand
npm run migration:run
npm run start:dev
npm run migration:show
npm run migration:run
```

El script SQL de Fase 3 crea el esquema inicial. TypeORM tiene `synchronize: false`; las migraciones se usarán para cambios incrementales.

El checkout usa pagos simulados y envío con costo cero en esta etapa. El endpoint de receta recibe una ruta privada ya almacenada (`/private/prescriptions/...`); la carga real del archivo y su proveedor de almacenamiento quedan pendientes de integrar. En una instalación con el DDL original ya aplicado, ejecute `npm run migration:run` para añadir la columna de nombre de producto guardada en el detalle del pedido.

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
