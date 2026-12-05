# Farmatica: Punto de venta y tienda en línea

## Fase 1 — Modelo de negocio y documento de requerimientos

**Curso:** Análisis y diseño de sistemas II, ULATINA  
**Empresa:** Farmatica, Costa Rica  
**Versión:** 1.0 — base para revisión del equipo

## 1. Resumen del sistema

Farmatica: Punto de venta y tienda en línea es una plataforma web para centralizar el catálogo, las existencias, los lotes y sus fechas de caducidad, las ventas presenciales, los pedidos digitales y la información de clientes. Tiene una tienda pública para clientes y un área interna para gerente y dependientes. El sistema busca reducir esperas y tareas manuales, vincular cada pedido con su cliente y conservar trazabilidad de las operaciones.

La solución se construirá con Angular y NestJS en TypeScript, PostgreSQL y TypeORM, según el stack definido para el proyecto. Los pagos y las entregas se registrarán como operaciones simuladas, sin conexión a pasarelas ni transportistas externos.

## 2. Modelo de negocio

### 2.1 Descripción de la empresa y del problema

Farmatica compra y vende productos farmacéuticos, medicamentos y artículos de cuidado personal. Su misión es facilitar el acceso oportuno y confiable a estos productos con un servicio responsable y eficiente. Su visión es ser reconocida por la calidad del servicio y la confiabilidad de sus productos.

La dependencia de un software de terceros terminó en la pérdida de información de clientes y dejó sin soporte una operación que carecía de pedidos en línea y mantenía inventarios y puntos de venta descentralizados. Aún se realizan manualmente la revisión de existencias, el control de vencimientos y la asociación de los pedidos con sus clientes. El proyecto propone una plataforma propia que integra estas actividades y conserva un historial consultable.

### 2.2 Productos y servicios

- Medicamentos y productos farmacéuticos disponibles en el catálogo.
- Productos de cuidado personal.
- Venta asistida en el punto de venta de la farmacia.
- Compra mediante la tienda en línea.
- Preparación de pedidos para retiro en sucursal o envío a domicilio.
- Consulta de disponibilidad, seguimiento del estado del pedido y atención asociada a una cuenta de cliente.

La publicación y venta de cada producto estarán sujetas a las políticas comerciales y regulatorias aplicables. El alcance académico no implementa una receta electrónica ni determina por sí solo si un producto requiere receta; esta condición debe ser definida por Farmatica antes de habilitar ventas reales.

### 2.3 Público objetivo y actores

| Actor | Necesidades y responsabilidades |
|---|---|
| Cliente | Registrarse, mantener sus datos, explorar productos, consultar disponibilidad, comprar, elegir pago y entrega, consultar pedidos y solicitar cancelación si el estado lo permite. |
| Dependiente / trabajador | Consultar y preparar pedidos, registrar clientes, registrar ventas presenciales, consultar inventario y proveedores según sus permisos. |
| Gerente | Administrar personal, roles y permisos, catálogo, categorías, inventario, proveedores, reportes y datos operativos. |
| Proveedor | Actor externo que abastece productos; sus datos de contacto y asociaciones con productos se administran en el sistema, pero no accede a la plataforma en esta fase. |

### 2.4 Propuesta de valor

- Una fuente central de información para productos, inventario, ventas y pedidos.
- Visibilidad de existencias y alertas para mínimos y próximos vencimientos.
- Compra digital con alternativas de retiro o envío y estados de pedido visibles.
- Historial que vincula pedidos y ventas con clientes cuando corresponda.
- Administración de accesos por rol y bitácora de operaciones críticas.

### 2.5 Fuentes de ingresos

La fuente primaria es la venta de medicamentos, productos farmacéuticos y artículos de cuidado personal, tanto presencial como en línea. El envío a domicilio puede generar un cargo de entrega si la política comercial de Farmatica así lo establece. No se consideran publicidad, suscripciones ni comisiones de terceros dentro del alcance actual.

### 2.6 Canales digitales y de atención

- Tienda web pública para consulta y compra desde computadora, tableta o teléfono.
- Punto de venta interno para compras presenciales.
- Retiro de pedidos en sucursal.
- Envío a domicilio gestionado por el personal de Farmatica y registrado en el sistema.

No se incluyen aplicaciones móviles nativas, integración con redes sociales, mensajería automatizada ni seguimiento GPS de entregas.

### 2.7 Cadena de valor

1. **Abastecimiento:** registrar proveedores y asociarlos con los productos que suministran.
2. **Recepción y control:** registrar existencias por producto y lote, fechas de vencimiento y niveles mínimos.
3. **Administración del catálogo:** mantener productos, categorías, precios, descripciones e información de disponibilidad.
4. **Comercialización:** presentar el catálogo en línea y atender ventas en el punto de venta.
5. **Pedido y cobro:** validar disponibilidad, conservar el detalle y registrar el medio y resultado simulado del pago.
6. **Preparación y entrega:** preparar el pedido, gestionar retiro o envío y registrar el avance hasta la entrega o cancelación.
7. **Servicio y control:** consultar el historial, atender al cliente y producir reportes de ventas e inventario.

### 2.8 Red de valor

| Participante | Intercambio de valor e información |
|---|---|
| Farmatica / gerente | Define catálogo, precios, políticas, roles, niveles mínimos y decisiones operativas. |
| Dependientes | Registran ventas y clientes, mantienen inventario operativo y preparan pedidos. |
| Clientes | Reciben información de productos, compran, eligen el tipo de entrega y aportan datos necesarios para gestionar sus pedidos. |
| Proveedores | Suministran productos; Farmatica conserva sus datos y las relaciones producto-proveedor. |
| Servicio de entrega / sucursal | Recibe los datos mínimos del pedido necesarios para retiro o despacho; en esta fase la coordinación se registra internamente. |
| Plataforma | Integra catálogo, existencias, clientes, pedidos, pagos simulados, entregas, reportes y bitácora. |

## 3. Alcance del producto

### Incluido

- Store-Front: página principal, catálogo, categorías, búsqueda, detalle, carrito, registro e inicio de sesión, compra y confirmación.
- Panel interno de gerente y dependiente con accesos según rol.
- Administración de usuarios, clientes, productos, categorías, inventario, lotes, vencimientos y proveedores.
- Pedido en línea, pago simulado, retiro o envío y seguimiento de estado.
- Venta presencial y registro histórico de ventas.
- Reportes de ventas e inventario, bitácora y controles de seguridad del stack definido.
- Persistencia relacional en PostgreSQL y migraciones de TypeORM.

### Fuera del alcance de esta versión académica

- Procesamiento de tarjetas o transferencias con una pasarela real.
- Integración con SINPE, bancos, facturación electrónica, aseguradoras, transportistas o sistemas externos.
- Gestión de múltiples sucursales con inventarios independientes, salvo que se confirme como requisito posterior.
- Prescripción, expediente clínico, diagnóstico o consejo médico.
- App nativa, GPS, automatización de mercadeo y portal de proveedores.

## 4. Supuestos y decisiones de interpretación

1. **RF-21 y RF-23 duplicados:** se consolidan como RF-21 «Cancelar pedidos» para cliente y empleado, sujeto a reglas de rol y estado. El RF-23 queda reservado como duplicado y no genera una función adicional.
2. **RF-19 incompleto:** se interpreta como validar existencias al confirmar la compra y reservar o descontar inventario de forma transaccional para evitar sobreventa. En la fase de diseño de datos se decidirá el mecanismo exacto de reserva.
3. **Estados del pedido:** se adopta el flujo propuesto en RF-24; las transiciones permitidas se detallarán en la Fase 2. El pago contra entrega/en sucursal puede dejar el pedido pendiente de pago mientras se prepara, según la política que se acuerde.
4. **Eliminación de registros:** clientes, empleados, productos y pedidos con historial no se borran físicamente; se desactivan o archivan para preservar auditoría y referencias históricas. La eliminación definitiva solo sería posible si no existen dependencias y la política de retención lo permite.
5. **Usuarios y roles:** se parte de tres roles base: gerente, dependiente y cliente. El gerente administra los permisos de los empleados; no se asume un sistema arbitrario de permisos configurables por usuario hasta que se diseñe ese modelo.
6. **Inventario:** se modelará por producto y lote para soportar vencimientos. El sistema no permitirá vender unidades vencidas y debe advertir próximos vencimientos; el plazo concreto de alerta lo configura el negocio.
7. **Moneda y precios:** se asume colón costarricense (CRC) como moneda de presentación y almacenamiento monetario exacto, sujeto a confirmación de las reglas fiscales/comerciales de Farmatica.
8. **Entrega:** el costo, cobertura y tiempos de envío son políticas que configura Farmatica; esta fase no presupone tarifas ni zonas específicas.
9. **Datos personales:** se recopilan únicamente datos necesarios para la cuenta, contacto, compra y entrega, con acceso restringido y retención definida por el negocio. Este documento establece buenas prácticas de diseño y no constituye una certificación de cumplimiento legal.
10. **Ejecución académica:** al ser un equipo de máximo dos estudiantes, se prioriza un sistema modular integrado y demostrable, evitando servicios distribuidos y dependencias externas no requeridas.

## 5. Requerimientos funcionales

### 5.1 Usuarios y acceso

| ID | Requerimiento |
|---|---|
| RF-01 | El sistema debe permitir registrar clientes y empleados mediante formularios que validen campos obligatorios, formato y duplicidad. La creación de empleados estará restringida al gerente. |
| RF-02 | El sistema debe permitir iniciar y cerrar sesión de forma segura para los tipos de usuario autorizados. |
| RF-03 | El gerente debe poder consultar, modificar, desactivar y, cuando no existan dependencias históricas, eliminar cuentas de clientes y empleados. |
| RF-04 | El gerente debe poder asignar y modificar los roles/permisos de acceso de los empleados. |
| RF-05 | El cliente autenticado debe poder consultar y actualizar sus datos de perfil permitidos. |

### 5.2 Productos y catálogos

| ID | Requerimiento |
|---|---|
| RF-06 | Los empleados autorizados deben poder crear, consultar, modificar y desactivar productos del catálogo. |
| RF-07 | El sistema debe permitir organizar productos mediante categorías administrables. |
| RF-08 | El usuario debe poder buscar y filtrar productos por atributos disponibles, como nombre, categoría, marca y rango de precio. |
| RF-09 | El sistema debe mostrar si un producto está disponible para compra, sin revelar información interna innecesaria. |
| RF-10 | El gerente debe poder publicar, ocultar y administrar el catálogo visible para clientes. |
| RF-11 | El cliente debe poder filtrar el catálogo por categoría y características disponibles del producto. |

### 5.3 Inventarios

| ID | Requerimiento |
|---|---|
| RF-12 | Los empleados autorizados deben poder consultar existencias y registrar ajustes de inventario con motivo y responsable. |
| RF-13 | El sistema debe actualizar el inventario al confirmar ventas presenciales y pedidos según las reglas transaccionales definidas. |
| RF-14 | El gerente debe poder definir una cantidad mínima por producto y el sistema debe señalar existencias iguales o inferiores al umbral. |
| RF-15 | El sistema debe impedir cantidades negativas y evitar confirmar compras con existencias insuficientes. |
| RF-15A | El sistema debe registrar lotes y fechas de caducidad, no permitir vender unidades vencidas y alertar sobre vencimientos próximos según el umbral configurado. |

### 5.4 Pedidos, pagos, entregas y ventas

| ID | Requerimiento |
|---|---|
| RF-16 | El cliente debe poder consultar los productos publicados y disponibles. |
| RF-17 | El cliente debe poder agregar productos al carrito, cambiar cantidades y quitar artículos. |
| RF-18 | El sistema debe calcular y mostrar el subtotal y total estimado del carrito según precios y cargos configurados. |
| RF-19 | Antes de confirmar un pedido, el sistema debe validar disponibilidad y precio vigente; debe rechazar cantidades no disponibles y evitar sobreventa en confirmaciones simultáneas. |
| RF-20 | El sistema debe conservar el pedido y una copia de sus líneas, cantidades y precios unitarios al momento de compra. |
| RF-21 | El cliente puede solicitar cancelación de su pedido si aún no fue entregado y las reglas de estado lo permiten. El empleado autorizado puede cancelarlo con motivo. Toda cancelación debe conservar actor, fecha y motivo. (Unifica el RF-23 duplicado.) |
| RF-22 | Los empleados autorizados deben poder consultar los pedidos recibidos, con filtros y paginación. |
| RF-24 | El sistema debe permitir avanzar el pedido únicamente por transiciones válidas entre Pendiente, Pagado, En preparación, Listo/En camino, Entregado y Cancelado, según medio de entrega y pago. |
| RF-25 | El empleado debe poder registrar una venta presencial con sus productos, cantidades, precios, cliente opcional y medio de pago registrado. |
| RF-26 | El sistema debe conservar un registro consultable de ventas presenciales y pedidos completados. |
| RF-26A | El cliente debe poder elegir entre pago simulado con tarjeta, SINPE Móvil, contra entrega o pago en sucursal; no se almacenarán números de tarjeta ni credenciales financieras. |
| RF-26B | El cliente debe poder elegir retiro en sucursal o envío a domicilio. Para envío debe registrar/seleccionar dirección y el personal debe actualizar el estado de entrega. |

### 5.5 Proveedores

| ID | Requerimiento |
|---|---|
| RF-27 | El gerente debe poder crear, consultar, modificar y desactivar proveedores. |
| RF-28 | El gerente debe poder asociar productos con uno o varios proveedores. |
| RF-29 | Los empleados autorizados deben poder consultar la información de contacto de proveedores. |

### 5.6 Reportes y seguridad operativa

| ID | Requerimiento |
|---|---|
| RF-30 | El gerente debe poder consultar un reporte de ventas diarias. |
| RF-31 | El gerente debe poder consultar ventas entre fechas seleccionadas. |
| RF-32 | El gerente debe poder consultar el estado del inventario filtrando por criterios como producto, categoría, cantidad mínima y vencimiento. |
| RF-33 | El sistema debe registrar fecha y hora de los inicios de sesión exitosos asociados al usuario. |
| RF-34 | El sistema debe impedir que empleados accedan a funciones no autorizadas por su rol/permisos. |
| RF-35 | El gerente debe poder modificar los permisos de otros empleados sin poder elevar sus propios privilegios por esta vía. |

## 6. Requerimientos no funcionales y criterios de aceptación

| ID | Requerimiento | Criterio verificable |
|---|---|---|
| RNF-01 | Proteger contraseñas con bcrypt o Argon2 y mantener secretos fuera del código. Proteger datos personales mediante controles de acceso, transporte seguro en despliegue y respuestas minimizadas. | No se almacena ni devuelve una contraseña en texto plano; la configuración sensible procede del entorno. |
| RNF-02 | Validar las entradas tanto en Angular como en NestJS, incluyendo tipos, límites, formatos, valores permitidos y duplicidades. | Una entrada inválida se rechaza en servidor con respuesta controlada aunque se omita la validación del navegador. |
| RNF-03 | Mantener respuestas inferiores a dos segundos para operaciones comunes, excluyendo terceros, usando paginación, índices y consultas eficientes. | Las consultas de listas se paginan; las consultas representativas se miden en un ambiente de prueba documentado. |
| RNF-04 | Ofrecer navegación consistente, formularios comprensibles, mensajes de validación, confirmación en operaciones críticas y diseño responsive accesible. | Se puede completar compra y tareas internas en móvil y escritorio; formularios tienen etiquetas y foco visible. |
| RNF-05 | Manejar errores de forma controlada y comunicar fallos del servicio sin exponer detalles internos. | Las respuestas muestran mensajes accionables y los logs no incluyen credenciales ni datos sensibles innecesarios. |
| RNF-06 | Registrar en bitácora quién realizó cada operación administrativa crítica y cuándo. | Ajustes de inventario, cambios de catálogo, permisos y cambios/cancelaciones de pedido dejan actor, fecha y tipo de operación. |
| RNF-07 | Proteger endpoints con autenticación, autorización RBAC, CORS restringido, Helmet y limitación de intentos de inicio de sesión. | Solicitudes anónimas o de rol insuficiente reciben 401/403; el origen no permitido no puede usar la API desde navegador; el límite de login se aplica. |
| RNF-08 | Reducir riesgo de inyección SQL y XSS mediante ORM y consultas parametrizadas, validación de DTOs, escape contextual y política segura de contenido. | La entrada de prueba no altera consultas ni se ejecuta como HTML/JavaScript en la interfaz. |
| RNF-09 | Gestionar sesiones con access token de vida corta y refresh token protegido, con expiración, renovación controlada y cierre de sesión que invalide la sesión según el diseño. | Token expirado no autoriza; logout impide renovar la sesión cerrada. |
| RNF-10 | Definir copias de respaldo y restauración para PostgreSQL y conservar auditoría según una política definida por el responsable del negocio. | Se entrega procedimiento o script y se documenta al menos una restauración en entorno local de desarrollo. |
| RNF-11 | Proveer skeleton loaders reutilizables y estados de carga, vacío y error en vistas con datos asíncronos. | Catálogo, detalle, carrito, pedidos y tablas administrativas muestran skeleton durante carga. |
| RNF-12 | Alinear el tratamiento de datos personales con las buenas prácticas de privacidad, minimización y seguridad aplicables en Costa Rica y OWASP. | El diseño documenta datos recolectados, acceso, finalidad y controles; la revisión legal final corresponde a Farmatica/institución. |

## 7. Reglas de negocio iniciales

- Solo productos publicados y con disponibilidad vendible se muestran como comprables.
- Un pedido conserva el precio y descripción comercial relevantes al momento de confirmación para mantener su historial.
- El inventario disponible no puede ser menor que cero. La confirmación de una venta debe evitar carreras entre compras concurrentes.
- Las unidades vencidas no se asignan a nuevas ventas. Los criterios de vencimiento próximo y mínimos son configurables por gerente.
- El acceso a funciones internas depende de autenticación, rol y permiso asignado.
- La cancelación depende del estado del pedido; una cancelación siempre deja registro de quién, cuándo y por qué.
- Los pagos son registros simulados. La aplicación no captura, almacena ni procesa datos reales de tarjetas.
- Retiro y envío tienen estados de entrega coherentes con el tipo elegido. Un pedido de retiro no se marca como «En camino».
- Los reportes internos solo están disponibles para usuarios autorizados y se generan con filtros explícitos de periodo o inventario.

## 8. Trazabilidad inicial de problemas a solución

| Problema observado | Respuesta del sistema | Requerimientos relacionados |
|---|---|---|
| Dependencia del sistema tercero y pérdida de clientes | Plataforma propia, cuentas de cliente e historial centralizado | RF-01 a RF-05, RF-20, RF-26, RNF-01, RNF-06, RNF-10 |
| Sin pedidos en línea | Store-Front, carrito, compra y seguimiento | RF-16 a RF-24, RF-26A, RF-26B |
| Inventario y puntos de venta descentralizados | Registro integrado de existencias y ventas | RF-12 a RF-15, RF-25, RF-26, RF-30 a RF-32 |
| Revisión manual de caducidad | Lotes, vencimientos y alertas | RF-15A, RF-32 |
| Pedido sin cliente asociado | Cuenta de cliente vinculada al pedido; cliente opcional en venta presencial | RF-01, RF-05, RF-20, RF-25 |
| Acceso no diferenciado | Roles y permisos con bitácora | RF-04, RF-33 a RF-35, RNF-06 a RNF-09 |

## 9. Criterios de aceptación de la Fase 1

La fase se considera lista para revisión cuando el equipo valide: (1) público objetivo y propuesta de valor, (2) canales y alcance, (3) reglas de cancelación y estados, (4) decisión sobre productos sujetos a receta, sucursales, envío y moneda/impuestos, y (5) el catálogo consolidado de RF/RNF. Los puntos aún no definidos están marcados como supuestos para confirmar antes de la implementación de los módulos que dependan de ellos.

## 10. Siguiente fase

Con la Fase 1 revisada, la Fase 2 desarrollará la arquitectura y los diagramas UML: casos de uso, clases, secuencia, actividades y estados del pedido. No se adelanta esa fase en este documento.
