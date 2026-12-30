import { ApiProperty } from '@nestjs/swagger';
import { Hall } from '../entities/hall.entity.js';
import { SeatDto } from './seat.dto.js';

export class HallWithSeatsDto extends Hall {
  @ApiProperty({ type: [SeatDto], description: 'Усі місця залу' })
  seats: SeatDto[];
}
