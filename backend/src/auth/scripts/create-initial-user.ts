import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { isEmail } from 'class-validator';
import { AppModule } from '../../app.module';
import { Role } from '../../authorization/entities/role.entity';
import { UserRoleAssignment } from '../../authorization/entities/user-role-assignment.entity';
import { PasswordHasher } from '../security/password-hasher.service';
import { User } from '../entities/user.entity';

async function createInitialUser(): Promise<void> {
  const email = process.env.INITIAL_USER_EMAIL?.trim();
  const displayName = process.env.INITIAL_USER_DISPLAY_NAME?.trim();
  const password = process.env.INITIAL_USER_PASSWORD;

  if (
    !email ||
    !isEmail(email) ||
    email.length > 320 ||
    !displayName ||
    displayName.length > 120 ||
    !password ||
    password.length < 14 ||
    password.length > 128
  ) {
    throw new Error(
      'Definí un email válido, un nombre de hasta 120 caracteres y una contraseña de 14 a 128 caracteres mediante INITIAL_USER_EMAIL, INITIAL_USER_DISPLAY_NAME e INITIAL_USER_PASSWORD.',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });

  try {
    const dataSource = app.get(DataSource);
    const passwordHasher = app.get(PasswordHasher);
    const passwordHash = await passwordHasher.hash(password);

    await dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
        ['initial-system-admin-provisioning'],
      );

      const usersRepository = manager.getRepository(User);
      if ((await usersRepository.count()) > 0) {
        throw new Error('Ya existe al menos un usuario. No se creó ninguna cuenta.');
      }

      const rolesRepository = manager.getRepository(Role);
      const systemAdminRole = await rolesRepository.findOne({
        where: { code: 'system_admin' },
      });

      if (!systemAdminRole) {
        throw new Error(
          'No existe el rol system_admin. Aplicá primero todas las migraciones de la base de datos.',
        );
      }

      const user = usersRepository.create({
        id: randomUUID(),
        email: email.toLowerCase(),
        displayName,
        passwordHash,
        isActive: true,
      });
      await usersRepository.save(user);

      const assignmentsRepository = manager.getRepository(UserRoleAssignment);
      const assignment = assignmentsRepository.create({
        id: randomUUID(),
        user,
        role: systemAdminRole,
        department: null,
        grantedBy: null,
        grantedAt: new Date(),
        expiresAt: null,
        revokedAt: null,
      });
      await assignmentsRepository.save(assignment);
    });

    process.stdout.write(
      'Usuario inicial creado y asignado como superadministrador.\\n',
    );
  } finally {
    await app.close();
  }
}

void createInitialUser().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Error desconocido.';
  process.stderr.write(`No se pudo crear el usuario inicial: ${message}\\n`);
  process.exitCode = 1;
});
