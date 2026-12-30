import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallWithSeatsDto } from './dto/hall-with-seats.dto.js';
import { SeatDto } from './dto/seat.dto.js';
import { Hall } from './entities/hall.entity.js';
import { ShowingsStoreService } from '../showings/showings-store.service.js';

@Injectable()
export class HallsService {
  private halls: Hall[] = [];

  constructor(private readonly showingsStore: ShowingsStoreService) {}

  create(createHallDto: CreateHallDto): Hall {
    if (this.halls.some((hall) => hall.name === createHallDto.name)) {
      throw new ConflictException(
        `Зал з назвою "${createHallDto.name}" вже існує`,
      );
    }
    const hall: Hall = {
      id: randomUUID(),
      name: createHallDto.name,
      rows: createHallDto.rows,
      seatsPerRow: createHallDto.seatsPerRow,
    };
    this.halls.push(hall);
    return hall;
  }

  findAll(): Hall[] {
    return this.halls;
  }

  /** Пошук без винятку: код помилки обирає той, хто викликає. */
  findById(id: string): Hall | undefined {
    return this.halls.find((hall) => hall.id === id);
  }

  findOne(id: string): Hall {
    const hall = this.findById(id);
    if (!hall) {
      throw new NotFoundException(`Зал з id ${id} не знайдено`);
    }
    return hall;
  }

  findOneWithSeats(id: string): HallWithSeatsDto {
    const { name, rows, seatsPerRow } = this.findOne(id);
    return { id, name, rows, seatsPerRow, seats: this.getSeats(id) };
  }

  /** Обчислює місця залу: ряд за рядом, у ряду за зростанням номера. */
  getSeats(id: string): SeatDto[] {
    const { rows, seatsPerRow } = this.findOne(id);
    return Array.from({ length: rows * seatsPerRow }, (_, index) => ({
      row: Math.floor(index / seatsPerRow) + 1,
      seat: (index % seatsPerRow) + 1,
    }));
  }

  remove(id: string): void {
    this.findOne(id);
    if (this.showingsStore.hasHall(id)) {
      throw new ConflictException(
        `Зал з id ${id} не можна видалити: на нього посилаються сеанси`,
      );
    }
    this.halls = this.halls.filter((hall) => hall.id !== id);
  }
}
