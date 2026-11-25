import { Global, Module } from '@nestjs/common';
import { RolesRepository } from './roles.repository.js';
import { RolesService } from './roles.service.js';
import { RolesController } from './roles.controller.js';
import { UsersRepository } from '../users/users.repository.js';
import { PermissionsModule } from '../permissions/permissions.module.js';

@Global()
@Module({
  imports: [PermissionsModule],
  controllers: [RolesController],
  providers: [RolesRepository, RolesService, UsersRepository],
  exports: [RolesService, RolesRepository],
})
export class RolesModule {}
