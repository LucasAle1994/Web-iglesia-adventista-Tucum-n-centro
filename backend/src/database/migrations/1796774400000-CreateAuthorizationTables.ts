import { MigrationInterface, QueryRunner } from 'typeorm';

const permissions = [
  'users.read',
  'users.create',
  'users.update',
  'users.deactivate',
  'users.assign_global_roles',
  'users.assign_department_roles',
  'departments.read',
  'departments.create',
  'departments.update',
  'activities.read',
  'activities.create',
  'activities.update',
  'activities.delete',
  'diffusion_requests.create',
  'diffusion_requests.read',
  'diffusion_requests.triage',
  'diffusion_requests.assign',
  'diffusion_requests.update_status',
  'diffusion_requests.close',
  'content.read',
  'content.create',
  'content.update',
  'content.delete_draft',
  'content.approve',
  'content.publish',
  'calendar.read',
  'calendar.manage',
  'campaigns.read',
  'campaigns.manage',
  'reports.read',
] as const;

const rolePermissions: Record<string, readonly string[]> = {
  system_admin: permissions,
  communications_admin: [
    'departments.read',
    'activities.read',
    'activities.create',
    'activities.update',
    'activities.delete',
    'diffusion_requests.create',
    'diffusion_requests.read',
    'diffusion_requests.triage',
    'diffusion_requests.assign',
    'diffusion_requests.update_status',
    'diffusion_requests.close',
    'content.read',
    'content.create',
    'content.update',
    'content.delete_draft',
    'content.approve',
    'content.publish',
    'calendar.read',
    'calendar.manage',
    'campaigns.read',
    'campaigns.manage',
    'reports.read',
  ],
  communications_collaborator: [
    'diffusion_requests.read',
    'diffusion_requests.update_status',
    'content.read',
    'content.create',
    'content.update',
    'content.delete_draft',
    'calendar.read',
    'campaigns.read',
  ],
  department_manager: [
    'departments.read',
    'activities.read',
    'activities.create',
    'activities.update',
    'activities.delete',
    'diffusion_requests.create',
    'diffusion_requests.read',
    'calendar.read',
  ],
  viewer: [
    'departments.read',
    'activities.read',
    'calendar.read',
    'campaigns.read',
  ],
};

export class CreateAuthorizationTables1796774400000 implements MigrationInterface {
  name = 'CreateAuthorizationTables1796774400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "departments" (
        "id" uuid NOT NULL,
        "code" varchar(64) NOT NULL,
        "name" varchar(160) NOT NULL,
        "description" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_departments_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_departments_code" UNIQUE ("code"),
        CONSTRAINT "CK_departments_code_not_empty" CHECK (length(trim("code")) > 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" uuid NOT NULL,
        "code" varchar(64) NOT NULL,
        "name" varchar(120) NOT NULL,
        "description" text,
        "scope_type" varchar(32) NOT NULL,
        "is_system" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_roles_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_roles_code" UNIQUE ("code"),
        CONSTRAINT "CK_roles_scope_type" CHECK (
          "scope_type" IN ('global', 'department', 'global_or_department')
        )
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "id" uuid NOT NULL,
        "code" varchar(128) NOT NULL,
        "resource" varchar(64) NOT NULL,
        "action" varchar(64) NOT NULL,
        "description" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_permissions_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_permissions_code" UNIQUE ("code"),
        CONSTRAINT "CK_permissions_code_not_empty" CHECK (length(trim("code")) > 0)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "role_permissions" (
        "role_id" uuid NOT NULL,
        "permission_id" uuid NOT NULL,
        CONSTRAINT "PK_role_permissions" PRIMARY KEY ("role_id", "permission_id"),
        CONSTRAINT "FK_role_permissions_role" FOREIGN KEY ("role_id")
          REFERENCES "roles"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_role_permissions_permission" FOREIGN KEY ("permission_id")
          REFERENCES "permissions"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "user_role_assignments" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "role_id" uuid NOT NULL,
        "department_id" uuid,
        "granted_by_user_id" uuid,
        "granted_at" timestamptz NOT NULL DEFAULT now(),
        "expires_at" timestamptz,
        "revoked_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_user_role_assignments_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_role_assignments_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_user_role_assignments_role" FOREIGN KEY ("role_id")
          REFERENCES "roles"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_user_role_assignments_department" FOREIGN KEY ("department_id")
          REFERENCES "departments"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_user_role_assignments_granted_by" FOREIGN KEY ("granted_by_user_id")
          REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "CK_user_role_assignments_expiration" CHECK (
          "expires_at" IS NULL OR "expires_at" > "granted_at"
        )
      )
    `);

    await queryRunner.query(
      'CREATE INDEX "IDX_user_role_assignments_user_id" ON "user_role_assignments" ("user_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_user_role_assignments_department_id" ON "user_role_assignments" ("department_id")',
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_role_assignments_active_scope"
       ON "user_role_assignments" (
         "user_id",
         "role_id",
         (COALESCE("department_id", '00000000-0000-0000-0000-000000000000'::uuid))
       )
       WHERE "revoked_at" IS NULL`,
    );

    for (const code of permissions) {
      const [resource, action] = code.split('.');
      await queryRunner.query(
        `INSERT INTO "permissions" ("id", "code", "resource", "action")
         VALUES (gen_random_uuid(), $1, $2, $3)
         ON CONFLICT ("code") DO NOTHING`,
        [code, resource, action],
      );
    }

    const roles = [
      ['system_admin', 'Superadministrador', 'Administración técnica de la plataforma.', 'global'],
      ['communications_admin', 'Administrador de Comunicaciones', 'Coordina la operación de Comunicaciones en todos los departamentos.', 'global'],
      ['communications_collaborator', 'Colaborador de Comunicaciones', 'Trabaja sobre solicitudes y contenidos asignados.', 'global'],
      ['department_manager', 'Responsable de departamento', 'Gestiona actividades y solicitudes de su departamento.', 'department'],
      ['viewer', 'Consulta', 'Acceso de solo lectura según el alcance asignado.', 'global_or_department'],
    ] as const;

    for (const [code, name, description, scopeType] of roles) {
      await queryRunner.query(
        `INSERT INTO "roles" ("id", "code", "name", "description", "scope_type", "is_system")
         VALUES (gen_random_uuid(), $1, $2, $3, $4, true)
         ON CONFLICT ("code") DO NOTHING`,
        [code, name, description, scopeType],
      );
    }

    for (const [roleCode, codes] of Object.entries(rolePermissions)) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" ("role_id", "permission_id")
         SELECT role."id", permission."id"
         FROM "roles" role
         INNER JOIN "permissions" permission
           ON permission."code" = ANY($2::varchar[])
         WHERE role."code" = $1
         ON CONFLICT DO NOTHING`,
        [roleCode, [...codes]],
      );
    }

    // If the previous authentication setup already created exactly one user,
    // preserve access by granting that sole account the initial system role.
    await queryRunner.query(`
      INSERT INTO "user_role_assignments" (
        "id", "user_id", "role_id", "department_id", "granted_by_user_id", "granted_at"
      )
      SELECT gen_random_uuid(), existing_user."id", system_role."id", NULL, NULL, now()
      FROM "users" existing_user
      CROSS JOIN "roles" system_role
      WHERE system_role."code" = 'system_admin'
        AND (SELECT count(*) FROM "users") = 1
        AND NOT EXISTS (SELECT 1 FROM "user_role_assignments")
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "user_role_assignments"');
    await queryRunner.query('DROP TABLE "role_permissions"');
    await queryRunner.query('DROP TABLE "permissions"');
    await queryRunner.query('DROP TABLE "roles"');
    await queryRunner.query('DROP TABLE "departments"');
  }
}
