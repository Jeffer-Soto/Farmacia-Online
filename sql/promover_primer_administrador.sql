/*
  Bootstrap one administrator without writing a plaintext password to SQL.
  First register this email through the application; registration creates a Cliente
  and stores its password with the application's PasswordHasher. Then run this file
  in SSMS as a database administrator after setting @Correo.
*/
USE [farmacia_online];
GO

DECLARE @Correo nvarchar(150) = N'CAMBIAR_POR_EL_CORREO_REGISTRADO';
IF @Correo = N'CAMBIAR_POR_EL_CORREO_REGISTRADO'
    THROW 50003, 'Indique el correo que ya registró en la aplicación.', 1;

UPDATE usuario
SET id_rol = rol.id_rol
FROM dbo.usuarios AS usuario
INNER JOIN dbo.roles AS rol ON rol.nombre = N'Administrador' AND rol.estado = 1
WHERE usuario.correo_normalizado = LOWER(LTRIM(RTRIM(@Correo)));

IF @@ROWCOUNT <> 1
    THROW 50004, 'No se encontró una única cuenta con ese correo; registre primero el cliente.', 1;

SELECT usuario.id_usuario, usuario.correo, rol.nombre AS rol, usuario.estado
FROM dbo.usuarios AS usuario
INNER JOIN dbo.roles AS rol ON rol.id_rol = usuario.id_rol
WHERE usuario.correo_normalizado = LOWER(LTRIM(RTRIM(@Correo)));
GO
