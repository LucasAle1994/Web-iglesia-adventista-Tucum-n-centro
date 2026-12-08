import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserManagementAudit1796860800000 implements MigrationInterface {
  name = 'CreateUserManagementAudit1796860800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "user_management_audit_logs" (
        "id" uuid NOT NULL,
        "actor_user_id" uuid,
        "target_user_id" uuid NOT NULL,
        "action" varchar(80) NOT NULL,
        "metadata" jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_management_audit_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_management_audit_actor" FOREIGN KEY ("actor_user_id")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_user_management_audit_target" FOREIGN KEY ("target_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      'CREATE INDEX "IDX_user_management_audit_target" ON "user_management_audit_logs" ("target_user_id", "created_at")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_user_management_audit_actor" ON "user_management_audit_logs" ("actor_user_id", "created_at")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "user_management_audit_logs"');
  }
}
