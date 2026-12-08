import { MigrationInterface, QueryRunner } from 'typeorm';

const departments = [
  ['anciano-de-iglesia', 'Anciano de Iglesia'],
  ['secretaria-de-iglesia', 'Secretaría de Iglesia'],
  ['tesoreria-de-iglesia', 'Tesorería de Iglesia'],
  ['diaconos', 'Diaconos'],
  ['diaconisas', 'Diaconisas'],
  ['e-sab-adultos', 'E. Sab. Adultos'],
  ['e-sab-joven', 'E. Sab. Joven'],
  ['ministerio-personal', 'Ministerio personal'],
  ['ministerio-del-nino', 'Ministerio del Niño'],
  ['ministerio-del-adolescente', 'Ministerio del Adolescente'],
  ['conquistadores', 'Conquistadores'],
  ['ministerio-joven', 'Ministerio Joven'],
  ['publicaciones', 'Publicaciones'],
  ['asa', 'ASA'],
  ['musica', 'Musica'],
  ['hogar-y-familia', 'Hogar y Familia'],
  ['salud', 'Salud'],
  ['mayordomia', 'Mayordomía'],
  ['comunicaciones', 'Comunicaciones'],
  ['audio-y-multimedia', 'Audio y Multimedia'],
  ['ministerio-de-la-mujer', 'Ministerio de la Mujer'],
  ['aventureros', 'Aventureros'],
  ['educacion', 'Educacion'],
  ['ministerio-del-hombre', 'Ministerio del Hombre'],
  ['coordinador-de-interesados', 'Coordinador de Interesados'],
] as const;

export class SeedOfficialDepartments1797033600000 implements MigrationInterface {
  name = 'SeedOfficialDepartments1797033600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [code, name] of departments) {
      await queryRunner.query(
        `INSERT INTO "departments" ("id", "code", "name", "description", "is_active")
         VALUES (gen_random_uuid(), $1, $2, NULL, true)
         ON CONFLICT ("code") DO NOTHING`,
        [code, name],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const [code] of [...departments].reverse()) {
      await queryRunner.query(
        `DELETE FROM "departments"
         WHERE "code" = $1
           AND NOT EXISTS (
             SELECT 1 FROM "user_role_assignments"
             WHERE "user_role_assignments"."department_id" = "departments"."id"
           )`,
        [code],
      );
    }
  }
}
