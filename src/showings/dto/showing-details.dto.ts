import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Showing } from '../entities/showing.entity.js';

/** Сеанс для читання: назви фільму й залу замість ідентифікаторів. */
export class ShowingDetailsDto extends OmitType(Showing, [
  'filmId',
  'hallId',
] as const) {
  @ApiProperty({ example: 'Тіні забутих предків' })
  filmTitle: string;

  @ApiProperty({ example: 'Червона зала' })
  hallName: string;
}
