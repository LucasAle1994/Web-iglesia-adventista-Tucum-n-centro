import { MigrationInterface, QueryRunner } from 'typeorm';

export class CompleteApplicationSchema1797206400000 implements MigrationInterface {
  name = 'CompleteApplicationSchema1797206400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Complete the diffusion request data model introduced by the initial migration.
    await queryRunner.query(`
      ALTER TABLE "diffusion_requests"
        ADD COLUMN "objective" text NOT NULL DEFAULT '',
        ADD COLUMN "contact_name" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN "contact_phone" varchar(40) NOT NULL DEFAULT '',
        ADD COLUMN "contact_email" varchar(320) NOT NULL DEFAULT '',
        ADD COLUMN "event_date" date NOT NULL DEFAULT CURRENT_DATE,
        ADD COLUMN "event_time" time,
        ADD COLUMN "location" varchar(240) NOT NULL DEFAULT '',
        ADD COLUMN "target_audience" varchar(500) NOT NULL DEFAULT '',
        ADD COLUMN "open_to_public" boolean NOT NULL DEFAULT false,
        ADD COLUMN "publication_text" text,
        ADD COLUMN "required_information" text
    `);
    await queryRunner.query(`
      ALTER TABLE "diffusion_requests"
        ALTER COLUMN "objective" DROP DEFAULT,
        ALTER COLUMN "contact_name" DROP DEFAULT,
        ALTER COLUMN "contact_phone" DROP DEFAULT,
        ALTER COLUMN "contact_email" DROP DEFAULT,
        ALTER COLUMN "event_date" DROP DEFAULT,
        ALTER COLUMN "location" DROP DEFAULT,
        ALTER COLUMN "target_audience" DROP DEFAULT
    `);

    await queryRunner.query(`
      CREATE TABLE "activities" (
        "id" uuid NOT NULL,
        "department_id" uuid NOT NULL,
        "created_by_user_id" uuid NOT NULL,
        "responsible_user_id" uuid,
        "title" varchar(160) NOT NULL,
        "description" text,
        "category" varchar(80),
        "start_at" timestamptz NOT NULL,
        "end_at" timestamptz,
        "location" varchar(240),
        "visibility" varchar(24) NOT NULL DEFAULT 'internal',
        "status" varchar(24) NOT NULL DEFAULT 'planned',
        "internal_notes" text,
        "archived_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_activities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_activities_department" FOREIGN KEY ("department_id")
          REFERENCES "departments"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_activities_created_by" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_activities_responsible" FOREIGN KEY ("responsible_user_id")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CK_activities_status" CHECK ("status" IN ('planned', 'confirmed', 'completed', 'cancelled')),
        CONSTRAINT "CK_activities_visibility" CHECK ("visibility" IN ('internal', 'public')),
        CONSTRAINT "CK_activities_date_range" CHECK ("end_at" IS NULL OR "end_at" > "start_at"),
        CONSTRAINT "CK_activities_title_not_empty" CHECK (length(trim("title")) > 0)
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_activities_department_start" ON "activities" ("department_id", "start_at")');
    await queryRunner.query('CREATE INDEX "IDX_activities_status_start" ON "activities" ("status", "start_at")');

    await queryRunner.query(`
      CREATE TABLE "calendar_events" (
        "id" uuid NOT NULL,
        "title" varchar(180) NOT NULL,
        "description" text,
        "starts_at" timestamptz NOT NULL,
        "ends_at" timestamptz,
        "all_day" boolean NOT NULL DEFAULT false,
        "location" varchar(240),
        "category" varchar(80),
        "status" varchar(24) NOT NULL DEFAULT 'scheduled',
        "created_by_user_id" uuid NOT NULL,
        "activity_id" uuid,
        "diffusion_request_id" uuid,
        "archived_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_calendar_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_calendar_events_created_by" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_calendar_events_activity" FOREIGN KEY ("activity_id")
          REFERENCES "activities"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_calendar_events_diffusion_request" FOREIGN KEY ("diffusion_request_id")
          REFERENCES "diffusion_requests"("id") ON DELETE SET NULL,
        CONSTRAINT "CK_calendar_events_date_range" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at"),
        CONSTRAINT "CK_calendar_events_source_exclusive" CHECK ("activity_id" IS NULL OR "diffusion_request_id" IS NULL),
        CONSTRAINT "CK_calendar_events_status" CHECK ("status" IN ('scheduled', 'completed', 'cancelled')),
        CONSTRAINT "CK_calendar_events_title_not_empty" CHECK (length(trim("title")) > 0)
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_calendar_events_starts_at" ON "calendar_events" ("starts_at")');
    await queryRunner.query('CREATE INDEX "IDX_calendar_events_status_starts_at" ON "calendar_events" ("status", "starts_at")');
    await queryRunner.query('CREATE INDEX "IDX_calendar_events_activity_id" ON "calendar_events" ("activity_id")');
    await queryRunner.query('CREATE INDEX "IDX_calendar_events_diffusion_request_id" ON "calendar_events" ("diffusion_request_id")');

    await queryRunner.query(`
      CREATE TABLE "calendar_event_reminders" (
        "id" uuid NOT NULL,
        "calendar_event_id" uuid NOT NULL,
        "recipient_user_id" uuid NOT NULL,
        "scheduled_at" timestamptz NOT NULL,
        "status" varchar(24) NOT NULL DEFAULT 'scheduled',
        "cancelled_at" timestamptz,
        "sent_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_calendar_event_reminders_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_calendar_event_reminders_event" FOREIGN KEY ("calendar_event_id")
          REFERENCES "calendar_events"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_calendar_event_reminders_recipient" FOREIGN KEY ("recipient_user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "CK_calendar_event_reminders_status" CHECK ("status" IN ('scheduled', 'cancelled'))
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_calendar_event_reminders_user_scheduled" ON "calendar_event_reminders" ("recipient_user_id", "scheduled_at")');
    await queryRunner.query('CREATE INDEX "IDX_calendar_event_reminders_event" ON "calendar_event_reminders" ("calendar_event_id")');

    await queryRunner.query(`
      CREATE TABLE "calendar_notifications" (
        "id" uuid NOT NULL,
        "recipient_user_id" uuid NOT NULL,
        "calendar_event_id" uuid NOT NULL,
        "calendar_event_reminder_id" uuid NOT NULL,
        "title" varchar(180) NOT NULL,
        "message" text NOT NULL,
        "read_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_calendar_notifications_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_calendar_notifications_recipient" FOREIGN KEY ("recipient_user_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_calendar_notifications_event" FOREIGN KEY ("calendar_event_id")
          REFERENCES "calendar_events"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_calendar_notifications_reminder" FOREIGN KEY ("calendar_event_reminder_id")
          REFERENCES "calendar_event_reminders"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_calendar_notifications_reminder" UNIQUE ("calendar_event_reminder_id")
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_calendar_notifications_recipient_created" ON "calendar_notifications" ("recipient_user_id", "created_at")');
    await queryRunner.query('CREATE INDEX "IDX_calendar_notifications_recipient_read" ON "calendar_notifications" ("recipient_user_id", "read_at")');

    await queryRunner.query(`
      CREATE TABLE "diffusion_request_attachments" (
        "id" uuid NOT NULL,
        "diffusion_request_id" uuid NOT NULL,
        "provider" varchar(24) NOT NULL DEFAULT 'cloudinary',
        "public_id" varchar(255) NOT NULL,
        "secure_url" text NOT NULL,
        "resource_type" varchar(12) NOT NULL,
        "original_name" varchar(255) NOT NULL,
        "mime_type" varchar(100) NOT NULL,
        "file_size" integer NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_diffusion_request_attachments_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_diffusion_request_attachments_request" FOREIGN KEY ("diffusion_request_id")
          REFERENCES "diffusion_requests"("id") ON DELETE CASCADE,
        CONSTRAINT "UQ_diffusion_request_attachments_public_id" UNIQUE ("public_id"),
        CONSTRAINT "CK_diffusion_request_attachments_provider" CHECK ("provider" = 'cloudinary'),
        CONSTRAINT "CK_diffusion_request_attachments_resource_type" CHECK ("resource_type" IN ('image', 'raw')),
        CONSTRAINT "CK_diffusion_request_attachments_file_size" CHECK ("file_size" > 0)
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_diffusion_request_attachments_request" ON "diffusion_request_attachments" ("diffusion_request_id", "created_at")');

    await queryRunner.query(`
      CREATE TABLE "diffusion_request_updates" (
        "id" uuid NOT NULL,
        "diffusion_request_id" uuid NOT NULL,
        "created_by_user_id" uuid NOT NULL,
        "type" varchar(24) NOT NULL,
        "message" text NOT NULL,
        "previous_status" varchar(32),
        "new_status" varchar(32),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_diffusion_request_updates_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_diffusion_request_updates_request" FOREIGN KEY ("diffusion_request_id")
          REFERENCES "diffusion_requests"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_diffusion_request_updates_created_by" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "CK_diffusion_request_updates_type" CHECK ("type" IN ('note', 'status_changed', 'assigned'))
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_diffusion_request_updates_request_created" ON "diffusion_request_updates" ("diffusion_request_id", "created_at")');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "diffusion_request_updates"');
    await queryRunner.query('DROP TABLE "diffusion_request_attachments"');
    await queryRunner.query('DROP TABLE "calendar_notifications"');
    await queryRunner.query('DROP TABLE "calendar_event_reminders"');
    await queryRunner.query('DROP TABLE "calendar_events"');
    await queryRunner.query('DROP TABLE "activities"');
    await queryRunner.query(`
      ALTER TABLE "diffusion_requests"
        DROP COLUMN "required_information",
        DROP COLUMN "publication_text",
        DROP COLUMN "open_to_public",
        DROP COLUMN "target_audience",
        DROP COLUMN "location",
        DROP COLUMN "event_time",
        DROP COLUMN "event_date",
        DROP COLUMN "contact_email",
        DROP COLUMN "contact_phone",
        DROP COLUMN "contact_name",
        DROP COLUMN "objective"
    `);
  }
}
