# Farmatica: modelo de datos

## Fase 3 — Modelo E-R, modelo lógico, diccionario y SQL

**Curso:** Análisis y diseño de sistemas II, ULATINA  
**Motor de este entregable:** Microsoft SQL Server  
**Herramienta prevista:** SQL Server Management Studio 20 (SSMS)  
**Base:** `farmacia_online`

Este diseño toma como base el script SQL Server adjunto por el usuario. Conserva sus entidades y convenciones en español, y añade las que faltaban para cubrir pedidos presenciales y digitales, proveedores, entregas, permisos, sesiones, bitácora y trazabilidad de existencias.

> **Cambio de stack:** las fases 1 y 2 mencionan PostgreSQL. Por instrucción del usuario, el script y el modelo de esta fase usan SQL Server/Transact-SQL. SSMS es la herramienta cliente; para ejecutar el script se requiere una instancia de SQL Server accesible. Si se mantiene este motor para la aplicación, NestJS/TypeORM deberá configurarse con el controlador de SQL Server (`mssql`) y no con el driver PostgreSQL.

## 1. Alcance y decisiones de modelado

- Los nombres de tablas y columnas se mantienen en español, siguiendo el script fuente.
- `usuarios.id_rol` asigna un rol principal. `permisos` y `rol_permiso` permiten limitar las funciones de cada rol sin cambiar el modelo de cuenta del script. Esto refina el diagrama de clases de la Fase 2, que mostraba varios roles por usuario.
- `categorias`, `marcas` y `productos` representan el catálogo; la disponibilidad vendible se deriva de los lotes no vencidos con unidades.
- `lotes_inventario.cantidad_disponible` es un saldo de consulta que actualiza el trigger al insertar movimientos. `movimientos_inventario` es el historial inmutable.
- `pedidos` conserva compras en línea, con `pedido_detalle` como snapshot de precio. `ventas` y `venta_detalle` conservan ventas de punto de venta.
- `entregas` distingue retiro en sucursal y envío a domicilio. La dirección es obligatoria solo para el envío. El cliente/dirección deben pertenecer al mismo usuario; esa regla se valida en el servicio de NestJS.
- `pagos` puede asociarse exactamente a un pedido o una venta. Los medios son simulados; no se persisten datos de tarjeta.
- Las recetas son datos sensibles. El campo `archivo_url` debería apuntar a almacenamiento privado con autorización, no a un enlace público. La aplicación valida que receta, pedido, cliente y detalle correspondan entre sí.
- Los estados y transiciones de pedido son validados por el backend; un `CHECK` solo limita el conjunto de valores posibles, no controla el flujo completo.
- Los encabezados `subtotal` y `total` se calculan/recalculan dentro de la transacción del servicio al crear o cambiar el detalle. El subtotal de cada línea sí es calculado por SQL Server.
- Las marcas de tiempo se almacenan en UTC. La interfaz presenta la hora local de Costa Rica.

## 2. Modelo entidad-relación

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : asigna
    ROLES ||--o{ ROL_PERMISO : concede
    PERMISOS ||--o{ ROL_PERMISO : incluye
    USUARIOS ||--o{ SESIONES : inicia
    USUARIOS ||--o{ DIRECCIONES : registra
    USUARIOS ||--o{ CARRITOS : posee
    CARRITOS ||--|{ CARRITO_DETALLE : contiene
    PRODUCTOS ||--o{ CARRITO_DETALLE : agrega
    CATEGORIAS ||--o{ PRODUCTOS : clasifica
    MARCAS o|--o{ PRODUCTOS : identifica
    PRODUCTOS ||--o{ LOTES_INVENTARIO : controla
    PRODUCTOS ||--o{ PRODUCTO_PROVEEDOR : abastece
    PROVEEDORES ||--o{ PRODUCTO_PROVEEDOR : suministra
    USUARIOS ||--o{ PEDIDOS : realiza
    PEDIDOS ||--|{ PEDIDO_DETALLE : contiene
    PRODUCTOS ||--o{ PEDIDO_DETALLE : vende
    PEDIDOS ||--o{ RECETAS_MEDICAS : adjunta
    USUARIOS ||--o{ RECETAS_MEDICAS : solicita
    USUARIOS o|--o{ RECETAS_MEDICAS : revisa
    RECETAS_MEDICAS o|--o{ PEDIDO_DETALLE : respalda
    PEDIDOS ||--o| ENTREGAS : requiere
    DIRECCIONES o|--o{ ENTREGAS : destino
    PEDIDOS o|--o{ PAGOS : liquida
    VENTAS o|--o{ PAGOS : liquida
    USUARIOS o|--o{ VENTAS : cliente
    USUARIOS ||--o{ VENTAS : empleado
    VENTAS ||--|{ VENTA_DETALLE : contiene
    PRODUCTOS ||--o{ VENTA_DETALLE : vende
    LOTES_INVENTARIO ||--o{ MOVIMIENTOS_INVENTARIO : registra
    PEDIDO_DETALLE o|--o{ MOVIMIENTOS_INVENTARIO : descuenta
    VENTA_DETALLE o|--o{ MOVIMIENTOS_INVENTARIO : descuenta
    USUARIOS o|--o{ MOVIMIENTOS_INVENTARIO : registra
    USUARIOS o|--o{ INGRESOS_SESION : identifica
    USUARIOS o|--o{ AUDITORIA : actor

    ROLES {
        int id_rol PK
        nvarchar nombre UK
        bit estado
    }
    PERMISOS {
        int id_permiso PK
        nvarchar codigo UK
    }
    ROL_PERMISO {
        int id_rol PK, FK
        int id_permiso PK, FK
    }
    USUARIOS {
        int id_usuario PK
        int id_rol FK
        nvarchar correo UK
        nvarchar password_hash
        bit estado
    }
    SESIONES {
        bigint id_sesion PK
        int id_usuario FK
        nvarchar refresh_token_hash UK
        datetime2 fecha_expiracion
    }
    DIRECCIONES {
        int id_direccion PK
        int id_usuario FK
        nvarchar provincia
        nvarchar canton
        nvarchar distrito
    }
    CATEGORIAS {
        int id_categoria PK
        nvarchar nombre UK
        bit estado
    }
    MARCAS {
        int id_marca PK
        nvarchar nombre UK
        bit estado
    }
    PRODUCTOS {
        int id_producto PK
        int id_categoria FK
        int id_marca FK
        nvarchar codigo UK
        decimal precio
        int cantidad_minima
        bit requiere_receta
    }
    PROVEEDORES {
        int id_proveedor PK
        nvarchar nombre
        nvarchar correo
        bit estado
    }
    PRODUCTO_PROVEEDOR {
        int id_producto PK, FK
        int id_proveedor PK, FK
    }
    LOTES_INVENTARIO {
        int id_lote PK
        int id_producto FK
        nvarchar numero_lote
        date fecha_vencimiento
        int cantidad_disponible
    }
    CARRITOS {
        int id_carrito PK
        int id_usuario FK
        nvarchar estado
    }
    CARRITO_DETALLE {
        int id_detalle_carrito PK
        int id_carrito FK
        int id_producto FK
        int cantidad
    }
    PEDIDOS {
        int id_pedido PK
        int id_usuario FK
        decimal subtotal
        decimal costo_envio
        decimal total
        nvarchar estado
    }
    PEDIDO_DETALLE {
        int id_detalle_pedido PK
        int id_pedido FK
        int id_producto FK
        int id_receta FK
        int cantidad
        decimal precio_unitario
    }
    RECETAS_MEDICAS {
        int id_receta PK
        int id_pedido FK
        int id_usuario FK
        int revisada_por FK
        nvarchar estado
    }
    ENTREGAS {
        int id_entrega PK
        int id_pedido FK, UK
        int id_direccion FK
        nvarchar metodo
        nvarchar estado
    }
    PAGOS {
        int id_pago PK
        int id_pedido FK
        int id_venta FK
        decimal monto
        nvarchar metodo_pago
        nvarchar estado
    }
    VENTAS {
        int id_venta PK
        int id_cliente FK
        int id_empleado FK
        decimal total
        datetime2 fecha_venta
    }
    VENTA_DETALLE {
        int id_detalle_venta PK
        int id_venta FK
        int id_producto FK
        int cantidad
        decimal precio_unitario
    }
    MOVIMIENTOS_INVENTARIO {
        bigint id_movimiento PK
        int id_lote FK
        int id_detalle_pedido FK
        int id_detalle_venta FK
        int cantidad_delta
    }
    INGRESOS_SESION {
        bigint id_ingreso PK
        int id_usuario FK
        nvarchar resultado
        datetime2 fecha_ingreso
    }
    AUDITORIA {
        bigint id_auditoria PK
        int id_usuario FK
        nvarchar accion
        nvarchar entidad
        datetime2 fecha_evento
    }
```

## 3. Modelo lógico relacional

Notación: **PK** clave primaria, **FK** clave foránea, **UK** valor único, `?` campo opcional. Los detalles, pagos, direcciones, ventas, auditoría y movimientos se conservan; las cuentas y catálogos se desactivan en vez de borrar historial.

```text
roles(id_rol PK, nombre UK, descripcion?, estado)
permisos(id_permiso PK, codigo UK, descripcion?)
rol_permiso(id_rol PK/FK -> roles, id_permiso PK/FK -> permisos)
usuarios(id_usuario PK, id_rol FK -> roles, nombre, apellidos, correo UK normalizado,
         telefono?, password_hash, estado, fecha_registro)
sesiones(id_sesion PK, id_usuario FK -> usuarios, refresh_token_hash UK,
         fecha_creacion, fecha_expiracion, fecha_revocacion?)
direcciones(id_direccion PK, id_usuario FK -> usuarios, provincia, canton, distrito,
            direccion_exacta, codigo_postal?, referencia?, estado)
categorias(id_categoria PK, nombre UK, descripcion?, estado)
marcas(id_marca PK, nombre UK, descripcion?, estado)
productos(id_producto PK, id_categoria FK -> categorias, id_marca? FK -> marcas,
          codigo UK, nombre, descripcion?, precio, cantidad_minima, requiere_receta, imagen_url?, estado, fecha_registro)
proveedores(id_proveedor PK, nombre, correo?, telefono?, contacto?, estado, fecha_registro)
producto_proveedor(id_producto PK/FK -> productos, id_proveedor PK/FK -> proveedores,
                   codigo_proveedor?)
lotes_inventario(id_lote PK, id_producto FK -> productos, numero_lote, fecha_vencimiento,
                 cantidad_inicial, cantidad_disponible, fecha_ingreso,
                 UK(id_producto, numero_lote))
carritos(id_carrito PK, id_usuario FK -> usuarios, estado, fecha_creacion,
         UK filtrada: un carrito activo por usuario)
carrito_detalle(id_detalle_carrito PK, id_carrito FK -> carritos, id_producto FK -> productos,
                cantidad, UK(id_carrito, id_producto))
pedidos(id_pedido PK, id_usuario FK -> usuarios, fecha_pedido, subtotal, costo_envio,
        total, estado, observaciones?)
entregas(id_entrega PK, id_pedido FK/UK -> pedidos, id_direccion? FK -> direcciones,
         metodo, estado, fecha_actualizacion, observaciones?)
recetas_medicas(id_receta PK, id_pedido FK -> pedidos, id_usuario FK -> usuarios,
                revisada_por? FK -> usuarios, archivo_url, fechas?, estado, observaciones?)
pedido_detalle(id_detalle_pedido PK, id_pedido FK -> pedidos, id_producto FK -> productos,
               id_receta? FK -> recetas_medicas, nombre_producto snapshot, cantidad, precio_unitario,
               subtotal calculado persistido)
ventas(id_venta PK, id_cliente? FK -> usuarios, id_empleado FK -> usuarios,
       fecha_venta, subtotal, total, estado)
venta_detalle(id_detalle_venta PK, id_venta FK -> ventas, id_producto FK -> productos,
              cantidad, precio_unitario, subtotal calculado persistido)
pagos(id_pago PK, id_pedido? FK -> pedidos, id_venta? FK -> ventas, monto, metodo_pago,
      estado, referencia?, fecha_pago; exactamente un padre pedido/venta)
movimientos_inventario(id_movimiento PK, id_lote FK -> lotes_inventario,
                       id_usuario? FK -> usuarios, id_detalle_pedido? FK -> pedido_detalle,
                       id_detalle_venta? FK -> venta_detalle, cantidad_delta, motivo, fecha_movimiento)
ingresos_sesion(id_ingreso PK, id_usuario? FK -> usuarios, correo_intentado?, resultado, fecha_ingreso)
auditoria(id_auditoria PK, id_usuario? FK -> usuarios, accion, entidad, id_registro?, detalles JSON?, fecha_evento)
```

## 4. Diccionario de datos

Todos los campos `id_*` son enteros `IDENTITY` salvo `id_sesion`, `id_ingreso` e `id_auditoria` (enteros `BIGINT IDENTITY`). `DATETIME2(0)` registra fecha y hora UTC. `BIT` representa verdadero/falso. Importes y precios son `DECIMAL(12,2)` en colones. `NVARCHAR` almacena texto Unicode.

### Seguridad y usuarios

| Tabla | Campos y significado |
|---|---|
| `roles` | `id_rol` PK; `nombre` único (Administrador, Dependiente, Cliente, Farmacéutico); `descripcion`; `estado` habilita/deshabilita el rol. |
| `permisos` | `id_permiso` PK; `codigo` único, usado en autorización; `descripcion`. |
| `rol_permiso` | `id_rol` + `id_permiso` PK compuesta/FK; define qué permisos pertenecen a cada rol. |
| `usuarios` | `id_usuario` PK; `id_rol` FK; `nombre`, `apellidos`, `correo`; `correo_normalizado` calculado para unicidad sin distinguir mayúsculas; `telefono`; `password_hash`; `estado`; `fecha_registro`. Nunca guardar contraseña en claro. |
| `sesiones` | `id_sesion` PK; `id_usuario` FK; `refresh_token_hash` único; `fecha_creacion`, `fecha_expiracion`, `fecha_revocacion`. Guarda hash del refresh token, no el token original. |
| `ingresos_sesion` | `id_ingreso` PK; `id_usuario` FK nullable para cuenta no identificada; `correo_intentado`; `resultado` (exitoso/fallido); `fecha_ingreso`. No guardar contraseña ni token. |
| `auditoria` | `id_auditoria` PK; `id_usuario` actor FK opcional; `accion`; `entidad`; `id_registro`; `detalles` JSON opcional y sin secretos; `fecha_evento`. |

### Clientes, catálogo y suministro

| Tabla | Campos y significado |
|---|---|
| `direcciones` | `id_direccion` PK; `id_usuario` FK dueño; `provincia`, `canton`, `distrito`, `direccion_exacta`; `codigo_postal`, `referencia`; `estado`. El servicio verifica propiedad al asociar un envío. |
| `categorias` | `id_categoria` PK; `nombre` único; `descripcion`; `estado`. |
| `marcas` | `id_marca` PK; `nombre` único; `descripcion`; `estado`. |
| `productos` | `id_producto` PK; `id_categoria` FK; `id_marca` FK opcional; `codigo` único/SKU; `nombre`; `descripcion`; `precio`; `cantidad_minima` para alertas de reposición; `requiere_receta`; `imagen_url`; `estado`; `fecha_registro`. |
| `proveedores` | `id_proveedor` PK; `nombre`; `correo`; `telefono`; `contacto`; `estado`; `fecha_registro`. |
| `producto_proveedor` | `id_producto` + `id_proveedor` PK/FK; `codigo_proveedor` permite guardar SKU del producto en ese proveedor. |
| `lotes_inventario` | `id_lote` PK; `id_producto` FK; `numero_lote`; `fecha_vencimiento`; `cantidad_inicial`; `cantidad_disponible`; `fecha_ingreso`; único por producto/lote. |

### Carrito, pedidos, recetas, pagos y entrega

| Tabla | Campos y significado |
|---|---|
| `carritos` | `id_carrito` PK; `id_usuario` FK; `estado` (activo/convertido/abandonado); `fecha_creacion`. Índice filtrado limita a un carrito activo por usuario. |
| `carrito_detalle` | `id_detalle_carrito` PK; `id_carrito` FK; `id_producto` FK; `cantidad` positiva; un producto aparece una vez por carrito. |
| `pedidos` | `id_pedido` PK; `id_usuario` cliente FK; `fecha_pedido`; `subtotal`; `costo_envio`; `total`; `estado`; `observaciones`. Los importes de encabezado los calcula la transacción de aplicación a partir del detalle. |
| `pedido_detalle` | `id_detalle_pedido` PK; `id_pedido` FK; `id_producto` FK; `id_receta` FK opcional; `nombre_producto` y `precio_unitario` snapshot; `cantidad`; `subtotal` calculado y persistido. |
| `recetas_medicas` | `id_receta` PK; `id_pedido` y `id_usuario` FK; `revisada_por` FK opcional; `archivo_url` privado; fechas de emisión/vencimiento/revisión; `estado` (pendiente/aprobada/rechazada); `observaciones`. |
| `entregas` | `id_entrega` PK; `id_pedido` FK único (como máximo una entrega); `id_direccion` FK nullable; `metodo` (retiro_sucursal/envio_domicilio); `estado`; `fecha_actualizacion`; `observaciones`. Restricción exige dirección solo para envío. |
| `pagos` | `id_pago` PK; `id_pedido` o `id_venta` (exactamente uno); `monto`; `metodo_pago`; `estado`; `referencia`; `fecha_pago`. Referencia única si se proporciona. No contiene número de tarjeta. |

### Ventas e inventario

| Tabla | Campos y significado |
|---|---|
| `ventas` | `id_venta` PK; `id_cliente` FK opcional; `id_empleado` FK obligatorio; `fecha_venta`; `subtotal`; `total`; `estado` (completada/anulada). |
| `venta_detalle` | `id_detalle_venta` PK; `id_venta` FK; `id_producto` FK; `cantidad`; `precio_unitario` snapshot; `subtotal` calculado persistido. |
| `movimientos_inventario` | `id_movimiento` PK; `id_lote` FK; `id_usuario` actor FK opcional; `id_detalle_pedido` o `id_detalle_venta` FK opcional; `cantidad_delta` firmado; `motivo`; `fecha_movimiento`. Trigger actualiza existencia y rechaza saldo negativo/venta de lote vencido. Movimientos no se editan: se compensan con uno nuevo. |

## 5. Script SQL Server

El DDL se encuentra en [farmacia_online.sql](../sql/farmacia_online.sql). Crea base, tablas, claves, restricciones, índices, triggers de inventario y permisos/roles iniciales. Es Transact-SQL para ejecutar desde SSMS 20 conectado a SQL Server; no es un script PostgreSQL.

### Reglas operativas para el backend

1. Ejecutar checkout en una transacción: validar el precio y los lotes disponibles, insertar detalles y movimientos negativos, registrar pago y entrega, recalcular totales y cambiar el carrito a `convertido`.
2. Insertar movimientos negativos asociados a `pedido_detalle` o `venta_detalle`; el trigger reduce `cantidad_disponible`, bloquea saldos negativos y rechaza consumo de lotes vencidos. Para saldos iniciales, crear el lote con `cantidad_disponible = 0` e insertar un movimiento positivo de recepción.
3. El servicio debe verificar que el lote usado corresponde al mismo producto del detalle, que el pedido/receta/cliente son coherentes y que la dirección pertenece al cliente. Esas reglas cruzan tablas y no se expresan con los `CHECK` de una sola tabla.
4. Las cancelaciones que devuelven unidades generan movimientos positivos compensatorios; nunca se modifica un movimiento pasado.
5. Guardar `password_hash` con Argon2 o bcrypt y `refresh_token_hash` como hash seguro. Usar consultas parametrizadas/TypeORM, roles de BD con mínimo privilegio y backups.

## 6. Ejecución

1. Abra SSMS 20 y conéctese a una instancia de SQL Server.
2. Abra `sql/farmacia_online.sql` y ejecute el archivo completo (`F5`). La cuenta necesita permisos para crear una base de datos y objetos.
3. Si `farmacia_online` ya existe, el script no la borra; use una base nueva/vacía o seleccione otro nombre antes de ejecutarlo. No lo ejecute sobre una base con datos que quiera conservar.
4. Para verificar, ejecute `SELECT name FROM farmacia_online.sys.tables ORDER BY name;` y consulte las filas iniciales de `dbo.roles` y `dbo.permisos`.

No se ejecutó contra un servidor SQL en esta fase; el script se entrega para revisión y ejecución en SSMS. La validación de restricciones/trigger debe realizarse en la instancia destino antes de conectar el backend.

## 7. Trazabilidad RF/RNF

| Elementos del modelo | Requerimientos cubiertos |
|---|---|
| Usuarios, roles, permisos, sesiones e ingresos | RF-01 a RF-05, RF-33 a RF-35, RNF-01, RNF-07, RNF-09 |
| Productos, categorías, marcas y proveedores | RF-06 a RF-11, RF-27 a RF-29 |
| Lotes, movimientos y vencimientos | RF-12 a RF-15, RF-15A, RF-32 |
| Carrito, pedidos y detalles | RF-16 a RF-24 |
| Recetas | Control adicional para productos que la requieren; su revisión queda trazada |
| Pagos y entregas | RF-26A, RF-26B |
| Ventas y detalles | RF-25, RF-26, RF-30, RF-31 |
| Índices, constraints, auditoría y secretos hash | RNF-01 a RNF-06, RNF-08 a RNF-10 |

## 8. Decisiones pendientes

- Confirmar formalmente SQL Server como motor final para el proyecto, ya que sustituye PostgreSQL indicado en Fases 1 y 2.
- Definir si los usuarios pueden tener más de un rol; este diseño conserva un rol principal por cuenta y varios permisos por rol.
- Definir almacenamiento privado y retención de archivos de recetas, además de quién puede revisarlas.
- Definir plazo de alerta de vencimiento, ubicación/costo de retiro y envío, y política de cancelación/reembolso.

El backend de Fase 4 está implementándose sobre SQL Server conforme a este esquema. La carga privada de archivos de recetas, las tarifas de envío y la pasarela de pago real requieren decisiones e integración adicionales.
