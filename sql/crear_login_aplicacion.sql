/*
  Run in SSMS as a SQL Server administrator after farmacia_online.sql.
  Replace the password locally. Do not commit this edited file or share it.
  This account has runtime read/write access, not schema-administration rights.
*/

USE [master];
GO

DECLARE @LoginName sysname = N'farmatica_app';
DECLARE @LoginPassword nvarchar(128) = N'CAMBIAR_POR_UNA_CLAVE_FUERTE';

IF @LoginPassword = N'CAMBIAR_POR_UNA_CLAVE_FUERTE'
    THROW 50001, 'Cambie la clave temporal antes de ejecutar este script.', 1;

IF SUSER_ID(@LoginName) IS NULL
BEGIN
    DECLARE @CreateLoginSql nvarchar(max) =
        N'CREATE LOGIN ' + QUOTENAME(@LoginName) +
        N' WITH PASSWORD = ' + QUOTENAME(@LoginPassword, '''') +
        N', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF;';
    EXEC sys.sp_executesql @CreateLoginSql;
END;
GO

IF DB_ID(N'farmacia_online') IS NULL
    THROW 50002, 'Primero ejecute sql/farmacia_online.sql.', 1;
GO

USE [farmacia_online];
GO

IF DATABASE_PRINCIPAL_ID(N'farmatica_app') IS NULL
    CREATE USER [farmatica_app] FOR LOGIN [farmatica_app] WITH DEFAULT_SCHEMA = [dbo];
ELSE
    ALTER USER [farmatica_app] WITH LOGIN = [farmatica_app], DEFAULT_SCHEMA = [dbo];
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members drm
    INNER JOIN sys.database_principals role_principal ON role_principal.principal_id = drm.role_principal_id
    INNER JOIN sys.database_principals member_principal ON member_principal.principal_id = drm.member_principal_id
    WHERE role_principal.name = N'db_datareader' AND member_principal.name = N'farmatica_app'
)
    ALTER ROLE [db_datareader] ADD MEMBER [farmatica_app];
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members drm
    INNER JOIN sys.database_principals role_principal ON role_principal.principal_id = drm.role_principal_id
    INNER JOIN sys.database_principals member_principal ON member_principal.principal_id = drm.member_principal_id
    WHERE role_principal.name = N'db_datawriter' AND member_principal.name = N'farmatica_app'
)
    ALTER ROLE [db_datawriter] ADD MEMBER [farmatica_app];
GO

SELECT name, type_desc
FROM sys.database_principals
WHERE name = N'farmatica_app';
GO
