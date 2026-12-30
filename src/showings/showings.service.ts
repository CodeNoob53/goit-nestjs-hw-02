import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsQueryDto } from './dto/find-showings-query.dto.js';
import { ShowingDetailsDto } from './dto/showing-details.dto.js';
import { Showing } from './entities/showing.entity.js';
import { ShowingsStoreService } from './showings-store.service.js';

@Injectable()
export class ShowingsService {
  constructor(
    private readonly showingsStore: ShowingsStoreService,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  create(createShowingDto: CreateShowingDto): Showing {
    if (!this.filmsService.findById(createShowingDto.filmId)) {
      throw new BadRequestException(
        `Фільм з id ${createShowingDto.filmId} не знайдено`,
      );
    }
    if (!this.hallsService.findById(createShowingDto.hallId)) {
      throw new BadRequestException(
        `Зал з id ${createShowingDto.hallId} не знайдено`,
      );
    }
    const showing: Showing = {
      id: randomUUID(),
      filmId: createShowingDto.filmId,
      hallId: createShowingDto.hallId,
      startsAt: this.parseFutureDate(createShowingDto.startsAt).toISOString(),
      price: createShowingDto.price,
    };
    this.showingsStore.add(showing);
    return showing;
  }

  findAll({ filmId, date }: FindShowingsQueryDto): ShowingDetailsDto[] {
    return this.showingsStore
      .findAll()
      .filter((showing) => !filmId || showing.filmId === filmId)
      .filter((showing) => !date || showing.startsAt.startsWith(date))
      .sort(
        (a, b) =>
          Date.parse(a.startsAt) - Date.parse(b.startsAt) ||
          (a.id < b.id ? -1 : 1),
      )
      .map((showing) => this.toDetails(showing));
  }

  findOne(id: string): Showing {
    const showing = this.showingsStore.findById(id);
    if (!showing) {
      throw new NotFoundException(`Сеанс з id ${id} не знайдено`);
    }
    return showing;
  }

  findOneDetails(id: string): ShowingDetailsDto {
    return this.toDetails(this.findOne(id));
  }

  /** Зводить дату до UTC, щоб сортування й фільтр не залежали від сервера. */
  private parseFutureDate(value: string): Date {
    const hasTimeWithoutOffset = /T[\d:.,]+$/.test(value);
    const date = new Date(hasTimeWithoutOffset ? `${value}Z` : value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(
        'startsAt має бути коректною датою ISO 8601',
      );
    }
    if (date.getTime() <= Date.now()) {
      throw new BadRequestException(
        'startsAt має вказувати на момент у майбутньому',
      );
    }
    return date;
  }

  private toDetails(showing: Showing): ShowingDetailsDto {
    return {
      id: showing.id,
      filmTitle: this.filmsService.findOne(showing.filmId).title,
      hallName: this.hallsService.findOne(showing.hallId).name,
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
