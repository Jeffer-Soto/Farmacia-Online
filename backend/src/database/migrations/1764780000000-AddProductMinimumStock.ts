import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductMinimumStock1764780000000 implements MigrationInterface {
  name = 'AddProductMinimumStock1764780000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      IF COL_LENGTH(N'dbo.productos', N'cantidad_minima') IS NULL
      BEGIN
        ALTER TABLE dbo.productos
          ADD cantidad_minima INT NOT NULL
            CONSTRAINT df_productos_cantidad_minima DEFAULT (0);
        ALTER TABLE dbo.productos
          ADD CONSTRAINT chk_productos_cantidad_minima CHECK (cantidad_minima >= 0);
      END
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      IF COL_LENGTH(N'dbo.productos', N'cantidad_minima') IS NOT NULL
      BEGIN
        ALTER TABLE dbo.productos DROP CONSTRAINT chk_productos_cantidad_minima;
        ALTER TABLE dbo.productos DROP CONSTRAINT df_productos_cantidad_minima;
        ALTER TABLE dbo.productos DROP COLUMN cantidad_minima;
      END
    `);
  }
}
