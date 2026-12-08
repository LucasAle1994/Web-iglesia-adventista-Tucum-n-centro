import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRolePermissionLookupIndexes1797292800000 implements MigrationInterface {
  name = 'AddRolePermissionLookupIndexes1797292800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE INDEX "IDX_178199805b901ccd220ab7740e" ON "role_permissions" ("role_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_17022daf3f885f7d35423e9971" ON "role_permissions" ("permission_id")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_17022daf3f885f7d35423e9971"');
    await queryRunner.query('DROP INDEX "IDX_178199805b901ccd220ab7740e"');
  }
}
