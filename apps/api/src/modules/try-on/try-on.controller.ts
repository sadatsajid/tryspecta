import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
  CreateTryOnSourceImageResponse,
  CreateTryOnUploadUrlResponse,
  DeleteTryOnResultResponse,
  DeleteTryOnSourceImageResponse,
  InitiateTryOnResponse,
  MeResponse,
  SaveTryOnResponse,
  SavedTryOnsResponse,
  SetTryOnSourceImageDefaultResponse,
  TryOnJobResponse,
  TryOnResultsResponse,
  TryOnSourceImagesResponse,
} from '@repo/types';
import {
  CreateTryOnSourceImageResponseSchema,
  CreateTryOnUploadUrlResponseSchema,
  DeleteTryOnResultResponseSchema,
  DeleteTryOnSourceImageResponseSchema,
  InitiateTryOnResponseSchema,
  SaveTryOnResponseSchema,
  SavedTryOnsResponseSchema,
  SetTryOnSourceImageDefaultResponseSchema,
  TryOnJobResponseSchema,
  TryOnResultsResponseSchema,
  TryOnSourceImagesResponseSchema,
} from '@repo/validators';
import type { Request } from 'express';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto';
import { CreateSourceImageDto } from './dto/create-source-image.dto';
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

  @Post('source-images')
  @ApiOperation({
    summary: 'Create a reusable saved photo from a temporary upload',
  })
  @ApiOkResponse({ description: 'Saved try-on source photo' })
  async createSourceImage(
    @Req() req: RequestWithMe,
    @Body() dto: CreateSourceImageDto,
  ): Promise<CreateTryOnSourceImageResponse> {
    return CreateTryOnSourceImageResponseSchema.parse(
      await this.tryOnService.createSourceImage(req.user.id, dto),
    );
  }

  @Get('source-images')
  @ApiOperation({
    summary: 'List reusable saved try-on photos for the authenticated user',
  })
  @ApiOkResponse({ description: 'Saved try-on photos' })
  async listSourceImages(
    @Req() req: RequestWithMe,
  ): Promise<TryOnSourceImagesResponse> {
    return TryOnSourceImagesResponseSchema.parse(
      await this.tryOnService.listSourceImages(req.user.id),
    );
  }

  @Patch('source-images/:id/default')
  @ApiOperation({
    summary: 'Mark a saved try-on photo as the default selection',
  })
  @ApiOkResponse({ description: 'Updated default try-on photo' })
  async setDefaultSourceImage(
    @Req() req: RequestWithMe,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<SetTryOnSourceImageDefaultResponse> {
    return SetTryOnSourceImageDefaultResponseSchema.parse(
      await this.tryOnService.setDefaultSourceImage(req.user.id, id),
    );
  }

  @Delete('source-images/:id')
  @ApiOperation({
    summary: 'Delete a saved try-on photo',
  })
  @ApiOkResponse({ description: 'Saved try-on photo deleted' })
  async deleteSourceImage(
    @Req() req: RequestWithMe,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<DeleteTryOnSourceImageResponse> {
    return DeleteTryOnSourceImageResponseSchema.parse(
      await this.tryOnService.deleteSourceImage(req.user.id, id),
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

  @Get('results')
  @ApiOperation({
    summary: 'List generated try-on results for the authenticated user',
  })
  @ApiOkResponse({ description: 'Generated try-on results' })
  async listResults(@Req() req: RequestWithMe): Promise<TryOnResultsResponse> {
    return TryOnResultsResponseSchema.parse(
      await this.tryOnService.listResults(req.user.id),
    );
  }

  @Delete('results/:id')
  @ApiOperation({
    summary: 'Delete a generated try-on result',
  })
  @ApiOkResponse({ description: 'Try-on result deleted' })
  async deleteResult(
    @Req() req: RequestWithMe,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<DeleteTryOnResultResponse> {
    return DeleteTryOnResultResponseSchema.parse(
      await this.tryOnService.deleteResult(req.user.id, id),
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
