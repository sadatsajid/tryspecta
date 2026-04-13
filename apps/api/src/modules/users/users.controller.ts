import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { MeResponse } from '@repo/types';
import { MeResponseSchema } from '@repo/validators';
import type { Request } from 'express';
type RequestWithMe = Request & { user: MeResponse };

@ApiTags('Users')
@ApiBearerAuth('bearer')
@Controller('users')
export class UsersController {
  /**
   * Returns the authenticated user. Requires `Authorization: Bearer <JWT>`
   * where JWT is signed with `INTERNAL_API_JWT_SECRET` and carries `sub` = user id.
   */
  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Current user profile' })
  @ApiResponse({
    status: 200,
    description: 'Authenticated user',
    schema: {
      type: 'object',
      required: ['id', 'email', 'createdAt'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        createdAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid JWT' })
  getMe(@Req() req: RequestWithMe): MeResponse {
    return MeResponseSchema.parse(req.user);
  }
}
