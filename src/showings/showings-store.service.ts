import { Injectable } from '@nestjs/common';
import { Showing } from './entities/showing.entity.js';

/**
 * Сховище сеансів без власних залежностей. Ним користуються і ShowingsService,
 * і сервіси фільмів та залів, тому між модулями не виникає циклу.
 */
@Injectable()
export class ShowingsStoreService {
  private showings: Showing[] = [];

  add(showing: Showing): void {
    this.showings.push(showing);
  }

  findAll(): Showing[] {
    return this.showings;
  }

  findById(id: string): Showing | undefined {
    return this.showings.find((showing) => showing.id === id);
  }

  hasFilm(filmId: string): boolean {
    return this.showings.some((showing) => showing.filmId === filmId);
  }

  hasHall(hallId: string): boolean {
    return this.showings.some((showing) => showing.hallId === hallId);
  }
}
