import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

const UNKNOWN_ID = '11111111-1111-4111-8111-111111111111';

describe('Cinema API (e2e)', () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  const createFilm = async (title = 'Film') =>
    (
      await api()
        .post('/films')
        .send({ title, durationMinutes: 90, releaseYear: 2000 })
        .expect(201)
    ).body;
  const createHall = async (name = 'Hall') =>
    (
      await api()
        .post('/halls')
        .send({ name, rows: 3, seatsPerRow: 5 })
        .expect(201)
    ).body;
  const postShowing = (body: object) => api().post('/showings').send(body);
  const createShowing = async (startsAt = '2090-01-01T10:00:00.000Z') => {
    const film = await createFilm();
    const hall = await createHall();
    const showing = (
      await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt,
        price: 12500,
      }).expect(201)
    ).body;
    return { film, hall, showing };
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    // Ті самі налаштування, що в main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(() => app.close());

  describe('films', () => {
    it('patches only the passed fields', async () => {
      const film = await createFilm();
      const { body } = await api()
        .patch(`/films/${film.id}`)
        .send({ title: 'New' })
        .expect(200);
      expect(body).toEqual({ ...film, title: 'New' });
      await api().patch(`/films/${film.id}`).send({}).expect(200, body);
    });

    it.each([
      { title: null },
      { title: '  ' },
      { durationMinutes: '90' },
      { durationMinutes: 0 },
      { id: 'x' },
    ])('rejects PATCH %j', async (patch) => {
      const film = await createFilm();
      await api().patch(`/films/${film.id}`).send(patch).expect(400);
      await api().get(`/films/${film.id}`).expect(200, film);
    });

    it.each([UNKNOWN_ID, 'not-a-uuid'])('answers 404 for %s', async (id) => {
      await api().get(`/films/${id}`).expect(404);
      await api().patch(`/films/${id}`).send({}).expect(404);
      await api().delete(`/films/${id}`).expect(404);
    });
  });

  describe('halls', () => {
    it('computes seats row by row', async () => {
      const hall = await createHall();
      const { body } = await api().get(`/halls/${hall.id}`).expect(200);
      expect(body.seats).toHaveLength(15);
      expect(body.seats[0]).toEqual({ row: 1, seat: 1 });
      expect(body.seats[5]).toEqual({ row: 2, seat: 1 });
      expect(body.seats[14]).toEqual({ row: 3, seat: 5 });
    });

    it('keeps names unique and frees the name after deletion', async () => {
      const hall = await createHall('Red');
      const same = { name: ' Red ', rows: 1, seatsPerRow: 1 };
      await api().post('/halls').send(same).expect(409);
      await api().delete(`/halls/${hall.id}`).expect(204, {});
      await api().post('/halls').send(same).expect(201);
    });
  });

  describe('showings', () => {
    it('sorts by start time, then by id, and combines filters', async () => {
      const filmA = await createFilm('A');
      const filmB = await createFilm('B');
      const hall = await createHall();
      const add = (filmId: string, startsAt: string) =>
        postShowing({ filmId, hallId: hall.id, startsAt, price: 1 }).expect(
          201,
        );
      await add(filmA.id, '2090-01-02T10:00:00Z');
      for (let i = 0; i < 5; i++) await add(filmB.id, '2090-01-01T10:00:00Z');
      // 01:00 +02:00 — це ще попередня доба за UTC
      await add(filmA.id, '2090-01-02T01:00:00+02:00');
      await add(filmA.id, '2090-01-01T08:00:00');

      const { body: all } = await api().get('/showings').expect(200);
      expect(all.map((s: any) => s.startsAt)).toEqual([
        '2090-01-01T08:00:00.000Z',
        ...Array(5).fill('2090-01-01T10:00:00.000Z'),
        '2090-01-01T23:00:00.000Z',
        '2090-01-02T10:00:00.000Z',
      ]);
      const sameTimeIds = all.slice(1, 6).map((s: any) => s.id);
      expect(sameTimeIds).toEqual(
        [...sameTimeIds].sort((a, b) => (a < b ? -1 : 1)),
      );
      expect(all[0]).toEqual({
        id: expect.any(String),
        filmTitle: 'A',
        hallName: 'Hall',
        startsAt: '2090-01-01T08:00:00.000Z',
        price: 1,
      });

      const count = async (query: string) =>
        (await api().get(`/showings?${query}`).expect(200)).body.length;
      expect(await count(`filmId=${filmA.id}`)).toBe(3);
      expect(await count('date=2090-01-01')).toBe(7);
      expect(await count(`filmId=${filmA.id}&date=2090-01-01`)).toBe(2);
      expect(await count(`filmId=${UNKNOWN_ID}`)).toBe(0);
    });

    it.each(['01-01-2090', '2090-02-30', '2090-1-1', '', '2090-01-01T10:00'])(
      'rejects date "%s"',
      async (date) => {
        await api().get('/showings').query({ date }).expect(400);
      },
    );

    it.each([
      ['filmId', UNKNOWN_ID, /Фільм/],
      ['hallId', UNKNOWN_ID, /Зал/],
      ['startsAt', '2020-01-01T00:00:00Z', /startsAt/],
      ['startsAt', '2090-02-30T00:00:00Z', /startsAt/],
      ['startsAt', '2090-W10-1', /startsAt/],
      ['startsAt', 3787000000000, /startsAt/],
      ['price', 0, /price/],
      ['price', 10.5, /price/],
      ['price', '100', /price/],
    ])('rejects %s = %s and names the reason', async (field, value, reason) => {
      const film = await createFilm();
      const hall = await createHall();
      const { body } = await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-01T10:00:00Z',
        price: 100,
        [field]: value,
      }).expect(400);
      expect(String(body.message)).toMatch(reason);
    });

    it('blocks deletion of a used film and hall', async () => {
      const { film, hall } = await createShowing();
      await api().delete(`/films/${film.id}`).expect(409);
      await api().delete(`/halls/${hall.id}`).expect(409);
    });
  });

  describe('bookings', () => {
    const book = (showingId: string, seats: unknown) =>
      api().post(`/showings/${showingId}/bookings`).send({ seats });
    const bookedSeats = async (showingId: string) => {
      const { body } = await api()
        .get(`/showings/${showingId}/seats`)
        .expect(200);
      expect(body).toHaveLength(15);
      return body
        .filter((s: any) => s.isBooked)
        .map((s: any) => `${s.row}:${s.seat}`);
    };

    it('books, conflicts without a partial write, and frees seats', async () => {
      const { showing } = await createShowing();
      const seats = [
        { row: 1, seat: 4 },
        { row: 3, seat: 5 },
      ];
      const { body: booking } = await book(showing.id, seats).expect(201);
      expect(booking).toEqual({
        id: expect.any(String),
        showingId: showing.id,
        seats,
        totalPrice: 25000,
      });

      await book(showing.id, [{ row: 2, seat: 2 }, seats[0]]).expect(409);
      expect(await bookedSeats(showing.id)).toEqual(['1:4', '3:5']);
      await api().get('/bookings').expect(200, [booking]);
      await api()
        .get(`/showings/${showing.id}/bookings`)
        .expect(200, [booking]);

      await api().delete(`/bookings/${booking.id}`).expect(204, {});
      await api().delete(`/bookings/${booking.id}`).expect(404);
      expect(await bookedSeats(showing.id)).toEqual([]);
      await book(showing.id, seats).expect(201);
    });

    it('keeps bookings of different showings apart', async () => {
      const { film, hall, showing } = await createShowing();
      const { body: other } = await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-02T10:00:00Z',
        price: 1,
      }).expect(201);
      await book(showing.id, [{ row: 1, seat: 1 }]).expect(201);
      expect(await bookedSeats(other.id)).toEqual([]);
      await book(other.id, [{ row: 1, seat: 1 }]).expect(201);
    });

    it.each([
      [undefined],
      [null],
      [{}],
      [[]],
      [[null]],
      [[1]],
      [['1:1']],
      [[[]]],
      [[[{ row: 1, seat: 1 }]]],
      [[{ row: 1 }]],
      [[{ row: '1', seat: 1 }]],
      [[{ row: 0, seat: 1 }]],
      [[{ row: 1, seat: -1 }]],
      [[{ row: 1.5, seat: 1 }]],
      [[{ row: 4, seat: 1 }]],
      [[{ row: 1, seat: 6 }]],
      [[{ row: 1, seat: 1, price: 0 }]],
      [
        [
          { row: 1, seat: 1 },
          { row: 1, seat: 1 },
        ],
      ],
    ])('rejects seats %j', async (seats) => {
      const { showing } = await createShowing();
      await book(showing.id, seats).expect(400);
      await api().get('/bookings').expect(200, []);
    });

    it('answers 404 for an unknown showing', async () => {
      await book(UNKNOWN_ID, [{ row: 1, seat: 1 }]).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}`).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}/seats`).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}/bookings`).expect(404);
    });
  });

  it('describes every route in the OpenAPI document', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    expect(Object.keys(document.paths)).toHaveLength(10);
  });
});
