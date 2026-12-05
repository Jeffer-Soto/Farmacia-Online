# Fase 5 — Frontend Angular

La aplicación Angular usa componentes standalone, rutas con carga diferida, formularios reactivos en autenticación y checkout, e integración HTTP con `/api/v1`.

## Tienda

- Catálogo con búsqueda, categorías, disponibilidad, paginación y acceso al detalle.
- Agregar artículos al carrito y ajustar o quitar cantidades.
- Perfil, direcciones, checkout con retiro o envío, confirmación e historial de pedidos.
- Mensajes de carga, error, éxito y estados vacíos para los flujos principales.

## Operación interna

- Administrador y Dependiente: inicio de operaciones, gestión de productos/categorías/marcas, recepción y ajustes de inventario, alertas, flujo de pedidos, punto de venta, cuentas de clientes y empleados, proveedores y reportes.
- Farmacéutico: cola de revisión y actualización de estado de recetas.
- Guards de navegación por rol; la autorización final se mantiene en los guards del backend.

## Integración y alcance

`API_URL` apunta por defecto a `http://localhost:3000/api/v1`. El interceptor añade el access token y utiliza refresh token para renovar la sesión. La sesión del prototipo se mantiene en `sessionStorage`.

La API admite operaciones de catálogo, inventario, perfil, direcciones, carrito, pedidos, revisión de recetas, gestión de usuarios/clientes, proveedores, ventas presenciales e informes. Las pantallas administrativas de esos módulos se conectan a las rutas protegidas del backend. El almacenamiento y visualización privada de archivos de receta todavía requiere definir e integrar un proveedor de almacenamiento; la interfaz muestra la referencia recibida por la API.

Los pagos son simulados y el costo de envío se presenta en cero según el comportamiento actual del backend. No se configuró una base de datos externa durante esta fase.
