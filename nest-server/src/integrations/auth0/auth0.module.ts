import { Global, Module } from '@nestjs/common';
import { Auth0Service } from './auth0.service.js';

@Global()
@Module({
  providers: [Auth0Service],
  exports: [Auth0Service],
})
export class Auth0Module {}
