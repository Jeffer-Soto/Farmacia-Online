import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../role-name';

export const REQUIRED_ROLES = 'requiredRoles';
export const Roles = (...roles: RoleName[]) => SetMetadata(REQUIRED_ROLES, roles);
