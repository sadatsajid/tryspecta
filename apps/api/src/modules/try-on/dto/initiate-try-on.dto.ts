import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength } from 'class-validator';

export class InitiateTryOnDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Previously saved reusable source photo identifier',
  })
  @IsUUID()
  sourceImageId!: string;

  @ApiProperty({
    description: 'Version identifier for the consent copy shown to the user',
    example: 'v1',
  })
  @IsString()
  @MaxLength(64)
  consentVersion!: string;
}
