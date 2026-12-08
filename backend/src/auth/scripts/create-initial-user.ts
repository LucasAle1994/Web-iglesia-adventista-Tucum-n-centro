import { NestFactory } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import { isEmail } from 'class-validator';
import { AppModule } from '../../app.module';
import { PasswordHasher } from '../security/password-hasher.service';
import { UsersRepository } from '../repositories/users.repository';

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
