import { Global, Module } from '@nestjs/common';
import { PermissionsRepository } from './permissions.repository.js';
import { PermissionsService } from './permissions.service.js';
import { PermissionsController } from './permissions.controller.js';
import { RolesRepository } from '../roles/roles.repository.js';

@Global()
@Module({
  controllers: [PermissionsController],
  providers: [PermissionsRepository, PermissionsService, RolesRepository],
  exports: [PermissionsService, PermissionsRepository],
})
export class PermissionsModule {}
