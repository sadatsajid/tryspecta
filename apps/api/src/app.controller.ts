import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { HealthResponse } from '@repo/types';

@ApiTags('Health')
@Controller()
export class AppController {
  @Get('health')
  @ApiOperation({ summary: 'Liveness / readiness probe' })
  @ApiOkResponse({
    description: 'Service is up',
    schema: {
      type: 'object',
      required: ['ok', 'service'],
      properties: {
        ok: { type: 'boolean', example: true },
        service: { type: 'string', example: 'api' },
      },
    },
  })
  health(): HealthResponse {
    return { ok: true, service: 'api' };
  }
}
