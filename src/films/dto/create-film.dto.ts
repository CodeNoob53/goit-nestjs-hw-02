import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsPositive, IsString } from 'class-validator';
import { Trim } from '../../shared/trim.decorator.js';

export class CreateFilmDto {
  @ApiProperty({ example: 'Тіні забутих предків' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 97,
    type: 'integer',
    minimum: 1,
    description: 'Тривалість у хвилинах',
  })
  @IsInt()
  @IsPositive()
  durationMinutes: number;

  @ApiProperty({ example: 1965, type: 'integer', minimum: 1 })
  @IsInt()
  @IsPositive()
  releaseYear: number;
}
