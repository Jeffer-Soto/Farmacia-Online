import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderItemProductName1764780000001 implements MigrationInterface {
  name = 'AddOrderItemProductName1764780000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      IF COL_LENGTH(N'dbo.pedido_detalle', N'nombre_producto') IS NULL
      BEGIN
        ALTER TABLE dbo.pedido_detalle ADD nombre_producto NVARCHAR(150) NULL;
        UPDATE detalle
          SET nombre_producto = producto.nombre
        FROM dbo.pedido_detalle AS detalle
        INNER JOIN dbo.productos AS producto ON producto.id_producto = detalle.id_producto;
        ALTER TABLE dbo.pedido_detalle ALTER COLUMN nombre_producto NVARCHAR(150) NOT NULL;
      END
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      IF COL_LENGTH(N'dbo.pedido_detalle', N'nombre_producto') IS NOT NULL
        ALTER TABLE dbo.pedido_detalle DROP COLUMN nombre_producto;
    `);
  }
}
