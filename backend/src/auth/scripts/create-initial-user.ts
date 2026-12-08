import { NestFactory } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../../app.module';
import { PasswordHasher } from '../security/password-hasher.service';
import { UsersRepository } from '../repositories/users.repository';

async function createInitialUser(): Promise<void> {
  const email = process.env.INITIAL_USER_EMAIL?.trim();
  const displayName = process.env.INITIAL_USER_DISPLAY_NAME?.trim();
  const password = process.env.INITIAL_USER_PASSWORD;

  if (!email || !displayName || !password || password.length < 14) {
    throw new Error(
      'Definí INITIAL_USER_EMAIL, INITIAL_USER_DISPLAY_NAME e INITIAL_USER_PASSWORD (mínimo 14 caracteres).',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });

  try {
    const usersRepository = app.get(UsersRepository);
    const passwordHasher = app.get(PasswordHasher);

    if ((await usersRepository.count()) > 0) {
      throw new Error('Ya existe al menos un usuario. No se creó ninguna cuenta.');
    }

    const passwordHash = await passwordHasher.hash(password);
    await usersRepository.createInitialUser(
      randomUUID(),
      email,
      displayName,
      passwordHash,
    );

    process.stdout.write('Usuario inicial creado correctamente.\n');
  } finally {
    await app.close();
  }
}

void createInitialUser().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Error desconocido.';
  process.stderr.write(`No se pudo crear el usuario inicial: ${message}\n`);
  process.exitCode = 1;
});
