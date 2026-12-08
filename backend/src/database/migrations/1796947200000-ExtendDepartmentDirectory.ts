import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendDepartmentDirectory1796947200000 implements MigrationInterface {
  name = 'ExtendDepartmentDirectory1796947200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "departments"
        ADD COLUMN "responsible_name" varchar(160),
        ADD COLUMN "contact_email" varchar(254),
        ADD COLUMN "contact_phone" varchar(40),
        ADD COLUMN "internal_notes" text
    `);

    await queryRunner.query(`
      INSERT INTO "role_permissions" ("role_id", "permission_id")
      SELECT role."id", permission."id"
      FROM "roles" role
      INNER JOIN "permissions" permission ON permission."code" = 'departments.read'
      WHERE role."code" = 'communications_collaborator'
      ON CONFLICT DO NOTHING
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "role_permissions"
      WHERE "role_id" = (SELECT "id" FROM "roles" WHERE "code" = 'communications_collaborator')
        AND "permission_id" = (SELECT "id" FROM "permissions" WHERE "code" = 'departments.read')
    `);
    await queryRunner.query(`
      ALTER TABLE "departments"
        DROP COLUMN "internal_notes",
        DROP COLUMN "contact_phone",
        DROP COLUMN "contact_email",
        DROP COLUMN "responsible_name"
    `);
  }
}
