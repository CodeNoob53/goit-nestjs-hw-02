import { ApiProperty } from '@nestjs/swagger';

export class Hall {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Червона зала' })
  name: string;

  @ApiProperty({ example: 3, description: 'Кількість рядів' })
  rows: number;

  @ApiProperty({ example: 5, description: 'Кількість місць у ряду' })
  seatsPerRow: number;
}
