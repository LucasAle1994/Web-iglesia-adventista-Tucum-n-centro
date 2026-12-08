import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDiffusionRequests1797120000000 implements MigrationInterface {
  name = 'CreateDiffusionRequests1797120000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "diffusion_requests" (
        "id" uuid NOT NULL,
        "department_id" uuid NOT NULL,
        "created_by_user_id" uuid NOT NULL,
        "assigned_to_user_id" uuid,
        "title" varchar(160) NOT NULL,
        "description" text NOT NULL,
        "request_type" varchar(32) NOT NULL,
        "desired_date" date,
        "status" varchar(32) NOT NULL DEFAULT 'submitted',
        "communications_notes" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_diffusion_requests_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_diffusion_requests_department"
          FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_diffusion_requests_created_by"
          FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_diffusion_requests_assigned_to"
          FOREIGN KEY ("assigned_to_user_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CK_diffusion_requests_status" CHECK (
          "status" IN ('submitted', 'reviewing', 'in_progress', 'needs_information', 'completed', 'rejected')
        ),
        CONSTRAINT "CK_diffusion_requests_type" CHECK (
          "request_type" IN ('social_media', 'graphic_design', 'video', 'photography', 'announcement', 'event_coverage', 'other')
        ),
        CONSTRAINT "CK_diffusion_requests_title_not_empty" CHECK (length(trim("title")) > 0),
        CONSTRAINT "CK_diffusion_requests_description_not_empty" CHECK (length(trim("description")) > 0)
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "IDX_diffusion_requests_department_created" ON "diffusion_requests" ("department_id", "created_at" DESC)',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_diffusion_requests_assigned_status" ON "diffusion_requests" ("assigned_to_user_id", "status")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_diffusion_requests_status_created" ON "diffusion_requests" ("status", "created_at" DESC)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "diffusion_requests"');
  }
}
