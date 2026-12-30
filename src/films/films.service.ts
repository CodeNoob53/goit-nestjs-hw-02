import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './entities/film.entity.js';
import { ShowingsStoreService } from '../showings/showings-store.service.js';

@Injectable()
export class FilmsService {
  private films: Film[] = [];

  constructor(private readonly showingsStore: ShowingsStoreService) {}

  create(createFilmDto: CreateFilmDto): Film {
    const film: Film = {
      id: randomUUID(),
      title: createFilmDto.title,
      durationMinutes: createFilmDto.durationMinutes,
      releaseYear: createFilmDto.releaseYear,
    };
    this.films.push(film);
    return film;
  }

  findAll(): Film[] {
    return this.films;
  }

  /** Пошук без винятку: код помилки обирає той, хто викликає. */
  findById(id: string): Film | undefined {
    return this.films.find((film) => film.id === id);
  }

  findOne(id: string): Film {
    const film = this.findById(id);
    if (!film) {
      throw new NotFoundException(`Фільм з id ${id} не знайдено`);
    }
    return film;
  }

  update(id: string, updateFilmDto: UpdateFilmDto): Film {
    const film = this.findOne(id);
    Object.assign(film, updateFilmDto);
    return film;
  }

  remove(id: string): void {
    this.findOne(id);
    if (this.showingsStore.hasFilm(id)) {
      throw new ConflictException(
        `Фільм з id ${id} не можна видалити: на нього посилаються сеанси`,
      );
    }
    this.films = this.films.filter((film) => film.id !== id);
  }
}
