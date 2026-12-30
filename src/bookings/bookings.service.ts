import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SeatDto } from '../halls/dto/seat.dto.js';
import { HallsService } from '../halls/halls.service.js';
import { ShowingsService } from '../showings/showings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';
import { Booking } from './entities/booking.entity.js';

const seatKey = ({ row, seat }: SeatDto) => `${row}:${seat}`;

const describeSeats = (seats: SeatDto[]) =>
  seats.map(({ row, seat }) => `ряд ${row} місце ${seat}`).join(', ');

@Injectable()
export class BookingsService {
  private bookings: Booking[] = [];

  constructor(
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  /** Спершу перевіряє всі місця і лише потім записує: усе або нічого. */
  create(showingId: string, createBookingDto: CreateBookingDto): Booking {
    const showing = this.showingsService.findOne(showingId);
    const hall = this.hallsService.findOne(showing.hallId);

    const missing = createBookingDto.seats.filter(
      ({ row, seat }) => row > hall.rows || seat > hall.seatsPerRow,
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Місць немає в залі: ${describeSeats(missing)}`,
      );
    }

    const booked = this.getBookedSeatKeys(showingId);
    const taken = createBookingDto.seats.filter((place) =>
      booked.has(seatKey(place)),
    );
    if (taken.length > 0) {
      throw new ConflictException(
        `Місця вже заброньовані: ${describeSeats(taken)}`,
      );
    }

    const booking: Booking = {
      id: randomUUID(),
      showingId,
      seats: createBookingDto.seats.map(({ row, seat }) => ({ row, seat })),
      totalPrice: showing.price * createBookingDto.seats.length,
    };
    this.bookings.push(booking);
    return booking;
  }

  findAll(): Booking[] {
    return this.bookings;
  }

  findByShowing(showingId: string): Booking[] {
    this.showingsService.findOne(showingId);
    return this.bookings.filter((booking) => booking.showingId === showingId);
  }

  findSeats(showingId: string): SeatStatusDto[] {
    const { hallId } = this.showingsService.findOne(showingId);
    const booked = this.getBookedSeatKeys(showingId);
    return this.hallsService.getSeats(hallId).map((place) => ({
      row: place.row,
      seat: place.seat,
      isBooked: booked.has(seatKey(place)),
    }));
  }

  remove(id: string): void {
    if (!this.bookings.some((booking) => booking.id === id)) {
      throw new NotFoundException(`Бронювання з id ${id} не знайдено`);
    }
    this.bookings = this.bookings.filter((booking) => booking.id !== id);
  }

  private getBookedSeatKeys(showingId: string): Set<string> {
    return new Set(
      this.bookings
        .filter((booking) => booking.showingId === showingId)
        .flatMap((booking) => booking.seats.map(seatKey)),
    );
  }
}
