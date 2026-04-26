import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type {
  CreateTryOnUploadUrlResponse,
  InitiateTryOnResponse,
  MeResponse,
  SaveTryOnResponse,
  SavedTryOnsResponse,
  TryOnJobResponse,
} from '@repo/types';
import {
  CreateTryOnUploadUrlResponseSchema,
  InitiateTryOnResponseSchema,
  SaveTryOnResponseSchema,
  SavedTryOnsResponseSchema,
  TryOnJobResponseSchema,
} from '@repo/validators';
import type { Request } from 'express';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto';
import { InitiateTryOnDto } from './dto/initiate-try-on.dto';
import { TryOnService } from './try-on.service';

type RequestWithMe = Request & { user: MeResponse };

@ApiTags('Try On')
@ApiBearerAuth('bearer')
@Controller('try-on')
@UseGuards(AuthGuard('jwt'))
export class TryOnController {
  constructor(private readonly tryOnService: TryOnService) {}

  @Post('upload-url')
  @ApiOperation({
    summary: 'Create a signed upload URL for a raw selfie image',
  })
  @ApiOkResponse({ description: 'Upload target for direct object storage PUT' })
  createUploadUrl(
    @Req() req: RequestWithMe,
    @Body() dto: CreateUploadUrlDto,
  ): CreateTryOnUploadUrlResponse {
    return CreateTryOnUploadUrlResponseSchema.parse(
      this.tryOnService.createUploadTarget(req.user.id, dto.mimeType),
    );
  }

  @Post('initiate')
  @ApiOperation({ summary: 'Reserve a credit and start a try-on job' })
  @ApiOkResponse({ description: 'Accepted try-on job' })
  async initiate(
    @Req() req: RequestWithMe,
    @Body() dto: InitiateTryOnDto,
  ): Promise<InitiateTryOnResponse> {
    return InitiateTryOnResponseSchema.parse(
      await this.tryOnService.initiate(req.user.id, dto),
    );
  }

  @Get('saved')
  @ApiOperation({
    summary: 'List saved try-on results for the authenticated user',
  })
  @ApiOkResponse({ description: 'Saved try-on results' })
  async listSaved(@Req() req: RequestWithMe): Promise<SavedTryOnsResponse> {
    return SavedTryOnsResponseSchema.parse(
      await this.tryOnService.listSaved(req.user.id),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get the current status for a try-on job' })
  @ApiOkResponse({
    description: 'Current job state and signed result URL if ready',
  })
  async getJob(
    @Req() req: RequestWithMe,
    @Param('id') id: string,
  ): Promise<TryOnJobResponse> {
    return TryOnJobResponseSchema.parse(
      await this.tryOnService.getJob(req.user.id, id),
    );
  }

  @Post(':id/save')
  @ApiOperation({
    summary: 'Save a completed try-on result to the user history',
  })
  @ApiOkResponse({ description: 'Saved try-on entry' })
  async save(
    @Req() req: RequestWithMe,
    @Param('id') id: string,
  ): Promise<SaveTryOnResponse> {
    return SaveTryOnResponseSchema.parse(
      await this.tryOnService.saveResult(req.user.id, id),
    );
  }
}
