/*
===============================================================
PROYECTO: FARMATICA - PUNTO DE VENTA Y TIENDA EN LINEA
MOTOR: MICROSOFT SQL SERVER
HERRAMIENTA: SQL SERVER MANAGEMENT STUDIO 20 (SSMS)
BASE DE DATOS: farmacia_online
COMPATIBILIDAD: SQL Server 2016 SP1 o posterior

EJECUCION:
  1. Conectarse a una instancia de SQL Server desde SSMS.
  2. Ejecutar el archivo completo una vez.
  3. El script crea la base solo si no existe. Ejecútelo en una BD
     nueva/vacía; este DDL no elimina ni reemplaza tablas existentes.

NOTAS:
  - Los importes se guardan en CRC como decimal exacto.
  - Los tiempos se guardan en UTC (SYSUTCDATETIME()).
  - No se almacena información real de tarjetas.
  - Este motor reemplaza PostgreSQL para este entregable. Para que
    NestJS utilice esta BD también debe configurarse el driver MSSQL.
===============================================================
*/

IF DB_ID(N'farmacia_online') IS NULL
BEGIN
    CREATE DATABASE [farmacia_online];
END;
GO

USE [farmacia_online];
GO

CREATE TABLE dbo.roles (
    id_rol INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_roles PRIMARY KEY,
    nombre NVARCHAR(50) NOT NULL CONSTRAINT uq_roles_nombre UNIQUE,
    descripcion NVARCHAR(150) NULL,
    estado BIT NOT NULL CONSTRAINT df_roles_estado DEFAULT (1)
);
GO

CREATE TABLE dbo.permisos (
    id_permiso INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_permisos PRIMARY KEY,
    codigo NVARCHAR(80) NOT NULL CONSTRAINT uq_permisos_codigo UNIQUE,
    descripcion NVARCHAR(200) NULL
);
GO

CREATE TABLE dbo.rol_permiso (
    id_rol INT NOT NULL,
    id_permiso INT NOT NULL,
    CONSTRAINT pk_rol_permiso PRIMARY KEY (id_rol, id_permiso),
    CONSTRAINT fk_rol_permiso_rol FOREIGN KEY (id_rol) REFERENCES dbo.roles(id_rol),
    CONSTRAINT fk_rol_permiso_permiso FOREIGN KEY (id_permiso) REFERENCES dbo.permisos(id_permiso)
);
GO

CREATE TABLE dbo.usuarios (
    id_usuario INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_usuarios PRIMARY KEY,
    id_rol INT NOT NULL,
    nombre NVARCHAR(100) NOT NULL,
    apellidos NVARCHAR(100) NOT NULL,
    correo NVARCHAR(150) NOT NULL,
    correo_normalizado AS LOWER(LTRIM(RTRIM(correo))) PERSISTED,
    telefono NVARCHAR(20) NULL,
    password_hash NVARCHAR(255) NOT NULL,
    estado BIT NOT NULL CONSTRAINT df_usuarios_estado DEFAULT (1),
    fecha_registro DATETIME2(0) NOT NULL CONSTRAINT df_usuarios_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT fk_usuarios_roles FOREIGN KEY (id_rol) REFERENCES dbo.roles(id_rol)
);
GO
CREATE UNIQUE INDEX ux_usuarios_correo_normalizado ON dbo.usuarios(correo_normalizado);
GO

CREATE TABLE dbo.sesiones (
    id_sesion BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_sesiones PRIMARY KEY,
    id_usuario INT NOT NULL,
    refresh_token_hash NVARCHAR(255) NOT NULL,
    fecha_creacion DATETIME2(0) NOT NULL CONSTRAINT df_sesiones_fecha DEFAULT (SYSUTCDATETIME()),
    fecha_expiracion DATETIME2(0) NOT NULL,
    fecha_revocacion DATETIME2(0) NULL,
    CONSTRAINT uq_sesiones_refresh_hash UNIQUE (refresh_token_hash),
    CONSTRAINT chk_sesiones_expiracion CHECK (fecha_expiracion > fecha_creacion),
    CONSTRAINT fk_sesiones_usuarios FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO

CREATE TABLE dbo.direcciones (
    id_direccion INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_direcciones PRIMARY KEY,
    id_usuario INT NOT NULL,
    provincia NVARCHAR(100) NOT NULL,
    canton NVARCHAR(100) NOT NULL,
    distrito NVARCHAR(100) NOT NULL,
    direccion_exacta NVARCHAR(255) NOT NULL,
    codigo_postal NVARCHAR(20) NULL,
    referencia NVARCHAR(255) NULL,
    estado BIT NOT NULL CONSTRAINT df_direcciones_estado DEFAULT (1),
    CONSTRAINT fk_direcciones_usuarios FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO

CREATE TABLE dbo.categorias (
    id_categoria INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_categorias PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL CONSTRAINT uq_categorias_nombre UNIQUE,
    descripcion NVARCHAR(MAX) NULL,
    estado BIT NOT NULL CONSTRAINT df_categorias_estado DEFAULT (1)
);
GO

CREATE TABLE dbo.marcas (
    id_marca INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_marcas PRIMARY KEY,
    nombre NVARCHAR(100) NOT NULL CONSTRAINT uq_marcas_nombre UNIQUE,
    descripcion NVARCHAR(MAX) NULL,
    estado BIT NOT NULL CONSTRAINT df_marcas_estado DEFAULT (1)
);
GO

CREATE TABLE dbo.productos (
    id_producto INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_productos PRIMARY KEY,
    id_categoria INT NOT NULL,
    id_marca INT NULL,
    codigo NVARCHAR(50) NOT NULL CONSTRAINT uq_productos_codigo UNIQUE,
    nombre NVARCHAR(150) NOT NULL,
    descripcion NVARCHAR(MAX) NULL,
    precio DECIMAL(12,2) NOT NULL,
    cantidad_minima INT NOT NULL CONSTRAINT df_productos_cantidad_minima DEFAULT (0),
    requiere_receta BIT NOT NULL CONSTRAINT df_productos_receta DEFAULT (0),
    imagen_url NVARCHAR(500) NULL,
    estado BIT NOT NULL CONSTRAINT df_productos_estado DEFAULT (1),
    fecha_registro DATETIME2(0) NOT NULL CONSTRAINT df_productos_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_productos_precio CHECK (precio >= 0),
    CONSTRAINT chk_productos_cantidad_minima CHECK (cantidad_minima >= 0),
    CONSTRAINT fk_productos_categorias FOREIGN KEY (id_categoria) REFERENCES dbo.categorias(id_categoria),
    CONSTRAINT fk_productos_marcas FOREIGN KEY (id_marca) REFERENCES dbo.marcas(id_marca)
);
GO
CREATE INDEX ix_productos_nombre ON dbo.productos(nombre);
CREATE INDEX ix_productos_categoria_estado ON dbo.productos(id_categoria, estado);
GO

CREATE TABLE dbo.proveedores (
    id_proveedor INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_proveedores PRIMARY KEY,
    nombre NVARCHAR(150) NOT NULL,
    correo NVARCHAR(150) NULL,
    telefono NVARCHAR(30) NULL,
    contacto NVARCHAR(150) NULL,
    estado BIT NOT NULL CONSTRAINT df_proveedores_estado DEFAULT (1),
    fecha_registro DATETIME2(0) NOT NULL CONSTRAINT df_proveedores_fecha DEFAULT (SYSUTCDATETIME())
);
GO

CREATE TABLE dbo.producto_proveedor (
    id_producto INT NOT NULL,
    id_proveedor INT NOT NULL,
    codigo_proveedor NVARCHAR(80) NULL,
    CONSTRAINT pk_producto_proveedor PRIMARY KEY (id_producto, id_proveedor),
    CONSTRAINT fk_producto_proveedor_producto FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto),
    CONSTRAINT fk_producto_proveedor_proveedor FOREIGN KEY (id_proveedor) REFERENCES dbo.proveedores(id_proveedor)
);
GO

CREATE TABLE dbo.lotes_inventario (
    id_lote INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_lotes_inventario PRIMARY KEY,
    id_producto INT NOT NULL,
    numero_lote NVARCHAR(80) NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    cantidad_inicial INT NOT NULL,
    cantidad_disponible INT NOT NULL,
    fecha_ingreso DATETIME2(0) NOT NULL CONSTRAINT df_lotes_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_lote_cantidad_inicial CHECK (cantidad_inicial >= 0),
    CONSTRAINT chk_lote_cantidad_disponible CHECK (cantidad_disponible >= 0),
    CONSTRAINT uq_producto_lote UNIQUE (id_producto, numero_lote),
    CONSTRAINT fk_lotes_productos FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto)
);
GO
CREATE INDEX ix_lotes_producto_vencimiento ON dbo.lotes_inventario(id_producto, fecha_vencimiento) INCLUDE (cantidad_disponible);
GO

CREATE TABLE dbo.carritos (
    id_carrito INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_carritos PRIMARY KEY,
    id_usuario INT NOT NULL,
    estado NVARCHAR(20) NOT NULL CONSTRAINT df_carritos_estado DEFAULT (N'activo'),
    fecha_creacion DATETIME2(0) NOT NULL CONSTRAINT df_carritos_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_carritos_estado CHECK (estado IN (N'activo', N'convertido', N'abandonado')),
    CONSTRAINT fk_carritos_usuarios FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE UNIQUE INDEX ux_carrito_activo_usuario ON dbo.carritos(id_usuario) WHERE estado = N'activo';
GO

CREATE TABLE dbo.carrito_detalle (
    id_detalle_carrito INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_carrito_detalle PRIMARY KEY,
    id_carrito INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL CONSTRAINT df_carrito_cantidad DEFAULT (1),
    CONSTRAINT chk_carrito_cantidad CHECK (cantidad > 0),
    CONSTRAINT uq_carrito_producto UNIQUE (id_carrito, id_producto),
    CONSTRAINT fk_detalle_carrito FOREIGN KEY (id_carrito) REFERENCES dbo.carritos(id_carrito) ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto)
);
GO

CREATE TABLE dbo.pedidos (
    id_pedido INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_pedidos PRIMARY KEY,
    id_usuario INT NOT NULL,
    fecha_pedido DATETIME2(0) NOT NULL CONSTRAINT df_pedidos_fecha DEFAULT (SYSUTCDATETIME()),
    subtotal DECIMAL(12,2) NOT NULL CONSTRAINT df_pedidos_subtotal DEFAULT (0),
    costo_envio DECIMAL(12,2) NOT NULL CONSTRAINT df_pedidos_envio DEFAULT (0),
    total DECIMAL(12,2) NOT NULL CONSTRAINT df_pedidos_total DEFAULT (0),
    estado NVARCHAR(30) NOT NULL CONSTRAINT df_pedidos_estado DEFAULT (N'pendiente_validacion'),
    observaciones NVARCHAR(MAX) NULL,
    CONSTRAINT chk_pedido_subtotal CHECK (subtotal >= 0),
    CONSTRAINT chk_pedido_envio CHECK (costo_envio >= 0),
    CONSTRAINT chk_pedido_total CHECK (total >= 0),
    CONSTRAINT chk_pedidos_estado CHECK (estado IN (
        N'pendiente_validacion', N'pendiente_pago', N'pagado', N'preparando',
        N'listo_retiro', N'enviado', N'entregado', N'cancelado'
    )),
    CONSTRAINT fk_pedidos_usuarios FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE INDEX ix_pedidos_usuario_fecha ON dbo.pedidos(id_usuario, fecha_pedido DESC);
CREATE INDEX ix_pedidos_estado_fecha ON dbo.pedidos(estado, fecha_pedido DESC);
GO

CREATE TABLE dbo.entregas (
    id_entrega INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_entregas PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_direccion INT NULL,
    metodo NVARCHAR(20) NOT NULL,
    estado NVARCHAR(25) NOT NULL CONSTRAINT df_entregas_estado DEFAULT (N'pendiente'),
    fecha_actualizacion DATETIME2(0) NOT NULL CONSTRAINT df_entregas_fecha DEFAULT (SYSUTCDATETIME()),
    observaciones NVARCHAR(500) NULL,
    CONSTRAINT uq_entregas_pedido UNIQUE (id_pedido),
    CONSTRAINT chk_entregas_metodo CHECK (metodo IN (N'retiro_sucursal', N'envio_domicilio')),
    CONSTRAINT chk_entregas_estado CHECK (estado IN (
        N'pendiente', N'preparando', N'listo_retiro', N'en_camino', N'entregado', N'cancelado'
    )),
    CONSTRAINT chk_entregas_direccion CHECK (
        (metodo = N'retiro_sucursal' AND id_direccion IS NULL)
        OR (metodo = N'envio_domicilio' AND id_direccion IS NOT NULL)
    ),
    CONSTRAINT fk_entregas_pedido FOREIGN KEY (id_pedido) REFERENCES dbo.pedidos(id_pedido),
    CONSTRAINT fk_entregas_direccion FOREIGN KEY (id_direccion) REFERENCES dbo.direcciones(id_direccion)
);
GO

CREATE TABLE dbo.recetas_medicas (
    id_receta INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_recetas_medicas PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_usuario INT NOT NULL,
    revisada_por INT NULL,
    archivo_url NVARCHAR(500) NOT NULL,
    fecha_emision DATE NULL,
    fecha_vencimiento DATE NULL,
    fecha_revision DATETIME2(0) NULL,
    estado NVARCHAR(20) NOT NULL CONSTRAINT df_recetas_estado DEFAULT (N'pendiente'),
    observaciones NVARCHAR(MAX) NULL,
    CONSTRAINT chk_receta_fechas CHECK (
        fecha_vencimiento IS NULL OR fecha_emision IS NULL OR fecha_vencimiento >= fecha_emision
    ),
    CONSTRAINT chk_recetas_estado CHECK (estado IN (N'pendiente', N'aprobada', N'rechazada')),
    CONSTRAINT fk_recetas_pedidos FOREIGN KEY (id_pedido) REFERENCES dbo.pedidos(id_pedido),
    CONSTRAINT fk_recetas_usuarios FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario),
    CONSTRAINT fk_recetas_revisor FOREIGN KEY (revisada_por) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE INDEX ix_recetas_estado_pedido ON dbo.recetas_medicas(estado, id_pedido);
GO

CREATE TABLE dbo.pedido_detalle (
    id_detalle_pedido INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_pedido_detalle PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,
    id_receta INT NULL,
    nombre_producto NVARCHAR(150) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal AS (CONVERT(DECIMAL(12,2), cantidad * precio_unitario)) PERSISTED,
    CONSTRAINT chk_pedido_detalle_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_pedido_detalle_precio CHECK (precio_unitario >= 0),
    CONSTRAINT fk_detalle_pedidos FOREIGN KEY (id_pedido) REFERENCES dbo.pedidos(id_pedido),
    CONSTRAINT fk_detalle_productos FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto),
    CONSTRAINT fk_detalle_recetas FOREIGN KEY (id_receta) REFERENCES dbo.recetas_medicas(id_receta)
);
GO
CREATE INDEX ix_pedido_detalle_pedido ON dbo.pedido_detalle(id_pedido);
GO

CREATE TABLE dbo.ventas (
    id_venta INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_ventas PRIMARY KEY,
    id_cliente INT NULL,
    id_empleado INT NOT NULL,
    fecha_venta DATETIME2(0) NOT NULL CONSTRAINT df_ventas_fecha DEFAULT (SYSUTCDATETIME()),
    subtotal DECIMAL(12,2) NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    estado NVARCHAR(20) NOT NULL CONSTRAINT df_ventas_estado DEFAULT (N'completada'),
    CONSTRAINT chk_ventas_subtotal CHECK (subtotal >= 0),
    CONSTRAINT chk_ventas_total CHECK (total >= 0),
    CONSTRAINT chk_ventas_estado CHECK (estado IN (N'completada', N'anulada')),
    CONSTRAINT fk_ventas_cliente FOREIGN KEY (id_cliente) REFERENCES dbo.usuarios(id_usuario),
    CONSTRAINT fk_ventas_empleado FOREIGN KEY (id_empleado) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE INDEX ix_ventas_fecha ON dbo.ventas(fecha_venta);
CREATE INDEX ix_ventas_empleado_fecha ON dbo.ventas(id_empleado, fecha_venta DESC);
GO

CREATE TABLE dbo.venta_detalle (
    id_detalle_venta INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_venta_detalle PRIMARY KEY,
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal AS (CONVERT(DECIMAL(12,2), cantidad * precio_unitario)) PERSISTED,
    CONSTRAINT chk_venta_detalle_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_venta_detalle_precio CHECK (precio_unitario >= 0),
    CONSTRAINT fk_venta_detalle_venta FOREIGN KEY (id_venta) REFERENCES dbo.ventas(id_venta),
    CONSTRAINT fk_venta_detalle_producto FOREIGN KEY (id_producto) REFERENCES dbo.productos(id_producto)
);
GO
CREATE INDEX ix_venta_detalle_venta ON dbo.venta_detalle(id_venta);
GO

CREATE TABLE dbo.pagos (
    id_pago INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_pagos PRIMARY KEY,
    id_pedido INT NULL,
    id_venta INT NULL,
    monto DECIMAL(12,2) NOT NULL,
    metodo_pago NVARCHAR(30) NOT NULL,
    estado NVARCHAR(20) NOT NULL CONSTRAINT df_pagos_estado DEFAULT (N'pendiente'),
    referencia NVARCHAR(100) NULL,
    fecha_pago DATETIME2(0) NOT NULL CONSTRAINT df_pagos_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_pago_monto CHECK (monto > 0),
    CONSTRAINT chk_pagos_metodo CHECK (metodo_pago IN (
        N'tarjeta_simulada', N'sinpe_simulado', N'contra_entrega', N'pago_sucursal'
    )),
    CONSTRAINT chk_pagos_estado CHECK (estado IN (N'pendiente', N'aprobado', N'rechazado', N'reembolsado')),
    CONSTRAINT chk_pago_un_solo_origen CHECK (
        (CASE WHEN id_pedido IS NULL THEN 0 ELSE 1 END)
        + (CASE WHEN id_venta IS NULL THEN 0 ELSE 1 END) = 1
    ),
    CONSTRAINT fk_pagos_pedidos FOREIGN KEY (id_pedido) REFERENCES dbo.pedidos(id_pedido),
    CONSTRAINT fk_pagos_ventas FOREIGN KEY (id_venta) REFERENCES dbo.ventas(id_venta)
);
GO
CREATE UNIQUE INDEX ux_pagos_referencia_no_nula ON dbo.pagos(referencia) WHERE referencia IS NOT NULL;
CREATE INDEX ix_pagos_pedido_fecha ON dbo.pagos(id_pedido, fecha_pago DESC) WHERE id_pedido IS NOT NULL;
GO

CREATE TABLE dbo.movimientos_inventario (
    id_movimiento BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_movimientos_inventario PRIMARY KEY,
    id_lote INT NOT NULL,
    id_usuario INT NULL,
    id_detalle_pedido INT NULL,
    id_detalle_venta INT NULL,
    cantidad_delta INT NOT NULL,
    motivo NVARCHAR(30) NOT NULL,
    fecha_movimiento DATETIME2(0) NOT NULL CONSTRAINT df_movimientos_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_movimiento_delta CHECK (cantidad_delta <> 0),
    CONSTRAINT chk_movimiento_origen CHECK (id_detalle_pedido IS NULL OR id_detalle_venta IS NULL),
    CONSTRAINT chk_movimiento_motivo CHECK (motivo IN (
        N'recepcion', N'venta_pedido', N'venta_pos', N'devolucion', N'ajuste', N'cancelacion', N'merma'
    )),
    CONSTRAINT fk_movimiento_lote FOREIGN KEY (id_lote) REFERENCES dbo.lotes_inventario(id_lote),
    CONSTRAINT fk_movimiento_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario),
    CONSTRAINT fk_movimiento_detalle_pedido FOREIGN KEY (id_detalle_pedido) REFERENCES dbo.pedido_detalle(id_detalle_pedido),
    CONSTRAINT fk_movimiento_detalle_venta FOREIGN KEY (id_detalle_venta) REFERENCES dbo.venta_detalle(id_detalle_venta)
);
GO
CREATE INDEX ix_movimientos_lote_fecha ON dbo.movimientos_inventario(id_lote, fecha_movimiento DESC);
GO

CREATE TRIGGER dbo.trg_movimientos_aplicar_stock
ON dbo.movimientos_inventario
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        INNER JOIN dbo.lotes_inventario l ON l.id_lote = i.id_lote
        WHERE i.cantidad_delta < 0
          AND (i.id_detalle_pedido IS NOT NULL OR i.id_detalle_venta IS NOT NULL)
          AND l.fecha_vencimiento < CONVERT(
              DATE,
              SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'Central America Standard Time'
          )
    )
        THROW 51001, 'No se puede vender inventario de un lote vencido.', 1;

    DECLARE @delta TABLE (id_lote INT PRIMARY KEY, cantidad_delta INT NOT NULL);
    INSERT INTO @delta (id_lote, cantidad_delta)
    SELECT id_lote, SUM(cantidad_delta)
    FROM inserted
    GROUP BY id_lote;

    IF EXISTS (
        SELECT 1
        FROM dbo.lotes_inventario l WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN @delta d ON d.id_lote = l.id_lote
        WHERE l.cantidad_disponible + d.cantidad_delta < 0
    )
        THROW 51002, 'El movimiento dejaría existencias negativas.', 1;

    UPDATE l
       SET cantidad_disponible = l.cantidad_disponible + d.cantidad_delta
    FROM dbo.lotes_inventario l
    INNER JOIN @delta d ON d.id_lote = l.id_lote;
END;
GO

CREATE TRIGGER dbo.trg_movimientos_inmutables
ON dbo.movimientos_inventario
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 51003, 'Los movimientos de inventario son inmutables; registre un movimiento compensatorio.', 1;
END;
GO

CREATE TABLE dbo.ingresos_sesion (
    id_ingreso BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_ingresos_sesion PRIMARY KEY,
    id_usuario INT NULL,
    correo_intentado NVARCHAR(150) NULL,
    resultado NVARCHAR(15) NOT NULL,
    fecha_ingreso DATETIME2(0) NOT NULL CONSTRAINT df_ingresos_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_ingreso_resultado CHECK (resultado IN (N'exitoso', N'fallido')),
    CONSTRAINT fk_ingreso_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE INDEX ix_ingresos_usuario_fecha ON dbo.ingresos_sesion(id_usuario, fecha_ingreso DESC);
GO

CREATE TABLE dbo.auditoria (
    id_auditoria BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT pk_auditoria PRIMARY KEY,
    id_usuario INT NULL,
    accion NVARCHAR(80) NOT NULL,
    entidad NVARCHAR(80) NOT NULL,
    id_registro INT NULL,
    detalles NVARCHAR(MAX) NULL,
    fecha_evento DATETIME2(0) NOT NULL CONSTRAINT df_auditoria_fecha DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT chk_auditoria_json CHECK (detalles IS NULL OR ISJSON(detalles) = 1),
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuarios(id_usuario)
);
GO
CREATE INDEX ix_auditoria_entidad_fecha ON dbo.auditoria(entidad, fecha_evento DESC);
CREATE INDEX ix_auditoria_usuario_fecha ON dbo.auditoria(id_usuario, fecha_evento DESC);
GO

INSERT INTO dbo.roles (nombre, descripcion) VALUES
(N'Administrador', N'Gestiona la plataforma, personal y operaciones'),
(N'Dependiente', N'Atiende clientes, ventas presenciales y pedidos'),
(N'Cliente', N'Consulta el catálogo y realiza pedidos'),
(N'Farmaceutico', N'Revisa y valida recetas médicas');
GO

INSERT INTO dbo.permisos (codigo, descripcion) VALUES
(N'usuarios.gestionar', N'Crear, modificar y desactivar usuarios y permisos'),
(N'catalogo.gestionar', N'Administrar productos, categorías y marcas'),
(N'inventario.gestionar', N'Consultar y ajustar lotes e inventario'),
(N'pedidos.consultar', N'Consultar y preparar pedidos'),
(N'pedidos.cancelar', N'Cancelar pedidos permitidos con motivo'),
(N'recetas.revisar', N'Revisar recetas asociadas a pedidos'),
(N'ventas.registrar', N'Registrar ventas presenciales'),
(N'proveedores.gestionar', N'Administrar proveedores'),
(N'reportes.consultar', N'Consultar reportes de ventas e inventario'),
(N'auditoria.consultar', N'Consultar la bitácora administrativa'),
(N'catalogo.consultar', N'Consultar el catálogo publicado'),
(N'carrito.gestionar', N'Administrar el carrito propio'),
(N'pedidos.propios', N'Consultar pedidos propios'),
(N'perfil.gestionar', N'Consultar y actualizar el perfil propio');
GO

-- Mapeo inicial mínimo. El gerente puede ampliar el catálogo de permisos.
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM dbo.roles r
CROSS JOIN dbo.permisos p
WHERE r.nombre = N'Administrador';
GO

INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM dbo.roles r
INNER JOIN dbo.permisos p ON p.codigo IN (
    N'inventario.gestionar', N'pedidos.consultar', N'pedidos.cancelar', N'ventas.registrar'
)
WHERE r.nombre = N'Dependiente';
GO

INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM dbo.roles r
INNER JOIN dbo.permisos p ON p.codigo IN (N'pedidos.consultar', N'recetas.revisar')
WHERE r.nombre = N'Farmaceutico';
GO

INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT r.id_rol, p.id_permiso
FROM dbo.roles r
INNER JOIN dbo.permisos p ON p.codigo IN (
    N'catalogo.consultar', N'carrito.gestionar', N'pedidos.propios', N'perfil.gestionar'
)
WHERE r.nombre = N'Cliente';
GO

-- Consultas de verificación opcionales:
-- SELECT name FROM sys.tables WHERE schema_id = SCHEMA_ID(N'dbo') ORDER BY name;
-- EXEC sys.sp_help N'dbo.productos';
-- SELECT id_rol, nombre FROM dbo.roles ORDER BY id_rol;
