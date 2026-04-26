import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateUploadUrlDto {
  @ApiProperty({
    enum: ['image/jpeg', 'image/png', 'image/webp'],
    description: 'MIME type for the raw photo upload',
  })
  @IsString()
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  mimeType!: string;

  @ApiPropertyOptional({
    description: 'Optional client-side filename hint',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  fileName?: string;
}
