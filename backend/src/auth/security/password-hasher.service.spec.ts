import { PasswordHasher } from './password-hasher.service';

describe('PasswordHasher', () => {
  let hasher: PasswordHasher;

  beforeEach(() => {
    hasher = new PasswordHasher();
  });

  it('hashes passwords and verifies the correct password', async () => {
    const hash = await hasher.hash('a-long-test-password');
    await expect(hasher.verify(hash, 'a-long-test-password')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'a-different-password')).resolves.toBe(false);
  });

  it('does not accept malformed hashes', async () => {
    await expect(hasher.verify('not-a-valid-hash', 'password')).resolves.toBe(false);
  });
});
