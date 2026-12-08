import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationService } from '../authorization.service';
import { PermissionsGuard } from './permissions.guard';

describe('PermissionsGuard', () => {
  let reflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
  let authorizationService: { hasPermissions: ReturnType<typeof vi.fn> };
  let guard: PermissionsGuard;

  const createContext = (user?: { id: string; sessionId: string }) => {
    const handler = () => undefined;
    class TestController {}

    return {
      getHandler: () => handler,
      getClass: () => TestController,
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    reflector = { getAllAndOverride: vi.fn() };
    authorizationService = { hasPermissions: vi.fn() };
    guard = new PermissionsGuard(
      reflector as unknown as Reflector,
      authorizationService as unknown as AuthorizationService,
    );
  });

  it('denies endpoints without explicit permission metadata', async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    await expect(guard.canActivate(createContext({ id: 'u1', sessionId: 's1' })))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects requests without an authenticated user', async () => {
    reflector.getAllAndOverride.mockReturnValue(['activities.read']);

    await expect(guard.canActivate(createContext()))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('checks all declared permissions for the authenticated user', async () => {
    reflector.getAllAndOverride.mockReturnValue([
      'activities.read',
      'activities.update',
    ]);
    authorizationService.hasPermissions.mockResolvedValue(true);

    await expect(
      guard.canActivate(createContext({ id: 'u1', sessionId: 's1' })),
    ).resolves.toBe(true);

    expect(authorizationService.hasPermissions).toHaveBeenCalledWith('u1', [
      'activities.read',
      'activities.update',
    ]);
  });

  it('returns false when the user does not have the required permissions', async () => {
    reflector.getAllAndOverride.mockReturnValue(['content.publish']);
    authorizationService.hasPermissions.mockResolvedValue(false);

    await expect(
      guard.canActivate(createContext({ id: 'u1', sessionId: 's1' })),
    ).resolves.toBe(false);
  });
});
