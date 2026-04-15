import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { MeResponse, UpdateProfileResponse } from '@repo/types';
import {
  MeResponseSchema,
  UpdateProfileResponseSchema,
} from '@repo/validators';
import type { Request } from 'express';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';
type RequestWithMe = Request & { user: MeResponse };

@ApiTags('Users')
@ApiBearerAuth('bearer')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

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
        fullName: { type: 'string', nullable: true },
        gender: {
          type: 'string',
          nullable: true,
          enum: ['male', 'female', 'non_binary', 'prefer_not_to_say'],
        },
        createdAt: { type: 'string', format: 'date-time' },
        emailVerifiedAt: {
          type: 'string',
          format: 'date-time',
          nullable: true,
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Missing or invalid JWT' })
  getMe(@Req() req: RequestWithMe): MeResponse {
    return MeResponseSchema.parse(req.user);
  }

  @Patch('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({
    status: 200,
    description: 'Updated authenticated user',
  })
  async updateMe(
    @Req() req: RequestWithMe,
    @Body() dto: UpdateProfileDto,
  ): Promise<UpdateProfileResponse> {
    const user = await this.usersService.updateProfile(req.user.id, {
      fullName: dto.fullName,
      gender: dto.gender,
    });

    return UpdateProfileResponseSchema.parse({
      user: this.usersService.toMeResponse(user),
    });
  }
}
