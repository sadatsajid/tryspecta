import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class CreateSourceImageDto {
  @ApiProperty({
    description:
      'Temporary R2 object key previously issued by /try-on/upload-url',
  })
  @IsString()
  objectKey!: string;

  @ApiProperty({
    description: 'Version identifier for the consent copy shown to the user',
    example: 'v1',
  })
  @IsString()
  @MaxLength(64)
  consentVersion!: string;
}
