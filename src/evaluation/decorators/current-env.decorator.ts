import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedEnv, RequestWithEnv } from '../guards/api-key.guard.js';

export const CurrentEnv = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedEnv => {
    const req = ctx.switchToHttp().getRequest<RequestWithEnv>();
    return req.environment!;
  },
);