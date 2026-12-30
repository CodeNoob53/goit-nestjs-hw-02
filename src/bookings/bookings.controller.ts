import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../shared/error-response.dto.js';
import { uuidParamPipe } from '../shared/uuid-param.pipe.js';
import { BookingsService } from './bookings.service.js';
import { Booking } from './entities/booking.entity.js';

@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @ApiOperation({ summary: 'Отримати всі бронювання' })
  @ApiOkResponse({ type: [Booking] })
  findAll(): Booking[] {
    return this.bookingsService.findAll();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Скасувати бронювання і звільнити місця' })
  @ApiNoContentResponse({ description: 'Бронювання скасовано' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Бронювання не знайдено',
  })
  remove(@Param('id', uuidParamPipe) id: string): void {
    this.bookingsService.remove(id);
  }
}
