import { ForbiddenException, Injectable } from '@nestjs/common';
import { AuthorizationRepository } from './repositories/authorization.repository';

@Injectable()
export class AuthorizationService {
  constructor(private readonly repository: AuthorizationRepository) {}

  async hasPermissions(
    userId: string,
    permissionCodes: readonly string[],
    departmentId?: string,
  ): Promise<boolean> {
    if (permissionCodes.length === 0) return false;

    const results = await Promise.all(
      permissionCodes.map((code) =>
        this.repository.hasPermission(userId, code, departmentId),
      ),
    );

    return results.every(Boolean);
  }

  async assertPermissions(
    userId: string,
    permissionCodes: readonly string[],
    departmentId?: string,
  ): Promise<void> {
    const allowed = await this.hasPermissions(userId, permissionCodes, departmentId);
    if (!allowed) {
      throw new ForbiddenException('No tenés permisos para realizar esta operación.');
    }
  }
}
