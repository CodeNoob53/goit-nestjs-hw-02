import { Module } from '@nestjs/common';
import { HallsModule } from '../halls/halls.module.js';
import { ShowingsModule } from '../showings/showings.module.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { ShowingBookingsController } from './showing-bookings.controller.js';

@Module({
  imports: [ShowingsModule, HallsModule],
  controllers: [BookingsController, ShowingBookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
