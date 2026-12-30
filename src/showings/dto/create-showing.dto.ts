import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsPositive, IsUUID } from 'class-validator';

export class CreateShowingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hallId: string;

  @ApiProperty({
    example: '2030-05-20T18:30:00.000Z',
    description: 'Момент у майбутньому, ISO 8601. Без зміщення — UTC',
  })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt: string;

  @ApiProperty({
    example: 12500,
    type: 'integer',
    minimum: 1,
    description: 'Ціна квитка в копійках',
  })
  @IsInt()
  @IsPositive()
  price: number;
}
