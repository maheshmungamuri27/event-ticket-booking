import { beforeEach, describe, expect, it } from 'vitest';
import { daysFromNow, eventInput } from '../helpers/fixtures.js';
import { createTestApi, type TestApi } from '../helpers/api.js';

describe('HTTP API', () => {
  let api: TestApi;
  let admin: Awaited<ReturnType<TestApi['signUp']>>;
  let alice: Awaited<ReturnType<TestApi['signUp']>>;
  let bob: Awaited<ReturnType<TestApi['signUp']>>;

  beforeEach(async () => {
    api = createTestApi();
    admin = await api.signUp('Admin', 'admin');
    alice = await api.signUp('Alice');
    bob = await api.signUp('Bob');
  });

  const createEvent = async (overrides: Record<string, unknown> = {}) =>
    (await api.http.post('/api/events').set(...admin.auth).send(eventInput(overrides))).body;

  describe('infrastructure', () => {
    it('reports health without authentication', async () => {
      const res = await api.http.get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
    });

    it('answers unknown routes with a JSON 404', async () => {
      const res = await api.http.get('/api/nope');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('answers malformed JSON with a JSON 400', async () => {
      const res = await api.http
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": ');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });

    it('reports analytics with demand and revenue totals to every authenticated user', async () => {
      const event = await createEvent({ seatsAvailable: 50, price: 25 });
      await api.http.post(`/api/events/${event.id}/book`).set(...alice.auth).send({ tickets: 2 });

      const adminRes = await api.http.get('/api/analytics').set(...admin.auth);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body).toMatchObject({
        confirmedBookings: 1,
        ticketsSold: 2,
        grossRevenueCents: 5000,
        activeEvents: 1,
      });

      const userRes = await api.http.get('/api/analytics').set(...alice.auth);
      expect(userRes.status).toBe(200);

      const publicRes = await api.http.get('/api/analytics');
      expect(publicRes.status).toBe(401);
    });
  });

  describe('auth', () => {
    it('registers a user (201) without leaking the password hash', async () => {
      const res = await api.http
        .post('/api/auth/register')
        .send({ name: 'Carol', email: 'carol@example.com', password: 'password-123' });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ name: 'Carol', email: 'carol@example.com', role: 'user' });
      expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
    });

    it('cannot self-register as an admin', async () => {
      const res = await api.http
        .post('/api/auth/register')
        .send({ name: 'Mallory', email: 'm@example.com', password: 'password-123', role: 'admin' });
      expect(res.body.user.role).toBe('user');
    });

    it('rejects a duplicate email with 409', async () => {
      const res = await api.http
        .post('/api/auth/register')
        .send({ name: 'Alice 2', email: 'alice@example.com', password: 'password-123' });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('rejects invalid registration data with 400 and field details', async () => {
      const res = await api.http.post('/api/auth/register').send({ name: '', email: 'x', password: '1' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toHaveLength(3);
    });

    it('logs in and returns a token that works on protected routes', async () => {
      const login = await api.http
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'password-123' });
      expect(login.status).toBe(200);
      expect(login.body.user.email).toBe('alice@example.com');

      const res = await api.http.get('/api/events').set('Authorization', `Bearer ${login.body.token}`);
      expect(res.status).toBe(200);
    });

    it('rejects bad credentials with 401', async () => {
      const res = await api.http.post('/api/auth/login').send({ email: 'alice@example.com', password: 'nope-nope' });
      expect(res.status).toBe(401);
    });

    it('returns the current user from /api/auth/me', async () => {
      const res = await api.http.get('/api/auth/me').set(...alice.auth);
      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ id: alice.id, role: 'user' });
    });
  });

  describe('authentication guard', () => {
    it.each([
      ['get', '/api/events'],
      ['get', '/api/events/search'],
      ['post', '/api/events'],
      ['put', '/api/events/x'],
      ['delete', '/api/events/x'],
      ['post', '/api/events/x/book'],
      ['post', '/api/events/x/add-seats'],
      ['get', '/api/bookings/me'],
      ['post', '/api/bookings/x/cancel'],
      ['get', '/api/auth/me'],
    ] as const)('%s %s requires a token', async (method, path) => {
      const res = await api.http[method](path);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects an invalid token and a malformed header', async () => {
      expect((await api.http.get('/api/events').set('Authorization', 'Bearer junk')).status).toBe(401);
      expect((await api.http.get('/api/events').set('Authorization', 'Basic abc')).status).toBe(401);
    });
  });

  describe('events', () => {
    it('lets an admin create an event (201)', async () => {
      const res = await api.http.post('/api/events').set(...admin.auth).send(eventInput());
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ code: 'EVT-001', seatsAvailable: 100, price: 25.5 });
    });

    it('forbids non-admins from creating, updating, deleting events and adding seats', async () => {
      const event = await createEvent();
      const attempts = [
        api.http.post('/api/events').set(...alice.auth).send(eventInput({ code: 'NEW' })),
        api.http.put(`/api/events/${event.id}`).set(...alice.auth).send({ name: 'Hacked' }),
        api.http.delete(`/api/events/${event.id}`).set(...alice.auth),
        api.http.post(`/api/events/${event.id}/add-seats`).set(...alice.auth).send({ seats: 5 }),
      ];
      for (const res of await Promise.all(attempts)) {
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FORBIDDEN');
      }
    });

    it('rejects a duplicate event code with 409 and a clear message', async () => {
      await createEvent();
      const res = await api.http.post('/api/events').set(...admin.auth).send(eventInput({ name: 'Other' }));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({ code: 'EVENT_CODE_TAKEN' });
      expect(res.body.error.message).toContain('EVT-001');
    });

    it('rejects invalid event data with 400', async () => {
      const res = await api.http.post('/api/events').set(...admin.auth).send(eventInput({ price: -5 }));
      expect(res.status).toBe(400);
    });

    it('lists upcoming events to any authenticated user', async () => {
      await createEvent({ code: 'SOON', startsAt: daysFromNow(1) });
      await createEvent({ code: 'PAST', startsAt: daysFromNow(-1) });

      const res = await api.http.get('/api/events').set(...alice.auth);
      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON']);
    });

    it('searches by query string (and is not shadowed by /:id)', async () => {
      await createEvent({ code: 'JAZZ', name: 'Jazz Night', category: 'concert', price: 20 });
      await createEvent({ code: 'CUP', name: 'Cup Final', category: 'sports', price: 80 });

      const byCategory = await api.http.get('/api/events/search?category=sports').set(...alice.auth);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.map((e: { code: string }) => e.code)).toEqual(['CUP']);

      const byPrice = await api.http.get('/api/events/search?maxPrice=30&name=jazz').set(...alice.auth);
      expect(byPrice.body.map((e: { code: string }) => e.code)).toEqual(['JAZZ']);
    });

    it('rejects an invalid search with 400', async () => {
      const res = await api.http.get('/api/events/search?minPrice=abc').set(...alice.auth);
      expect(res.status).toBe(400);
    });

    it('returns a single event, or 404', async () => {
      const event = await createEvent();
      expect((await api.http.get(`/api/events/${event.id}`).set(...alice.auth)).body.id).toBe(event.id);
      expect((await api.http.get('/api/events/missing').set(...alice.auth)).status).toBe(404);
    });

    it('lets an admin update an event', async () => {
      const event = await createEvent();
      const res = await api.http.put(`/api/events/${event.id}`).set(...admin.auth).send({ name: 'Renamed', price: 40 });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Renamed', price: 40, venue: 'Blue Note Hall' });
    });

    it('rejects an update that reuses another event code with 409', async () => {
      await createEvent({ code: 'EVT-A' });
      const second = await createEvent({ code: 'EVT-B' });
      const res = await api.http.put(`/api/events/${second.id}`).set(...admin.auth).send({ code: 'EVT-A' });
      expect(res.status).toBe(409);
    });

    it('lets an admin delete an event (204), then 404s', async () => {
      const event = await createEvent();
      expect((await api.http.delete(`/api/events/${event.id}`).set(...admin.auth)).status).toBe(204);
      expect((await api.http.get(`/api/events/${event.id}`).set(...admin.auth)).status).toBe(404);
    });

    it('refuses to delete an event with confirmed bookings (409)', async () => {
      const event = await createEvent();
      await api.http.post(`/api/events/${event.id}/book`).set(...alice.auth).send({ tickets: 1 });
      const res = await api.http.delete(`/api/events/${event.id}`).set(...admin.auth);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });

    it('lets an admin add seats', async () => {
      const event = await createEvent({ seatsAvailable: 10 });
      const res = await api.http.post(`/api/events/${event.id}/add-seats`).set(...admin.auth).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('rejects invalid add-seats amounts with 400', async () => {
      const event = await createEvent();
      const res = await api.http.post(`/api/events/${event.id}/add-seats`).set(...admin.auth).send({ seats: 0 });
      expect(res.status).toBe(400);
    });
  });

  describe('bookings', () => {
    let eventId: string;

    beforeEach(async () => {
      eventId = (await createEvent({ seatsAvailable: 10, price: 25.5 })).id;
    });

    const seatsLeft = async () =>
      (await api.http.get(`/api/events/${eventId}`).set(...alice.auth)).body.seatsAvailable as number;

    it('books tickets (201) and decreases seats', async () => {
      const res = await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: alice.id,
        eventId,
        tickets: 2,
        totalPrice: 51,
        status: 'confirmed',
      });
      expect(await seatsLeft()).toBe(8);
    });

    it.each([0, -2, 1.5, '3', null])('rejects %s tickets with 400 and keeps seats', async (tickets) => {
      const res = await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets });
      expect(res.status).toBe(400);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects a missing body with 400', async () => {
      const res = await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth);
      expect(res.status).toBe(400);
    });

    it('rejects more tickets than seats with a clear 400', async () => {
      const res = await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets: 11 });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({ code: 'INSUFFICIENT_SEATS' });
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking a started event with 409', async () => {
      api.ctx.clock.set(daysFromNow(8));
      const res = await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
    });

    it('returns 404 when booking an unknown event', async () => {
      const res = await api.http.post('/api/events/missing/book').set(...alice.auth).send({ tickets: 1 });
      expect(res.status).toBe(404);
    });

    it('lists only the logged-in user\'s bookings with event details', async () => {
      await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets: 1 });
      await api.http.post(`/api/events/${eventId}/book`).set(...bob.auth).send({ tickets: 3 });

      const res = await api.http.get('/api/bookings/me').set(...alice.auth);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ tickets: 1, canCancel: true, event: { id: eventId, name: 'Jazz Night' } });
    });

    describe('cancelling', () => {
      let bookingId: string;

      beforeEach(async () => {
        bookingId = (await api.http.post(`/api/events/${eventId}/book`).set(...alice.auth).send({ tickets: 4 })).body.id;
      });

      it('cancels the booking (200) and restores the seats', async () => {
        const res = await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...alice.auth);
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('cancelled');
        expect(await seatsLeft()).toBe(10);
      });

      it("forbids cancelling someone else's booking (403)", async () => {
        const res = await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...bob.auth);
        expect(res.status).toBe(403);
        expect(await seatsLeft()).toBe(6);
      });

      it('forbids even an admin from cancelling a booking they do not own', async () => {
        const res = await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...admin.auth);
        expect(res.status).toBe(403);
      });

      it('rejects a second cancellation (409)', async () => {
        await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...alice.auth);
        const res = await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...alice.auth);
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('ALREADY_CANCELLED');
        expect(await seatsLeft()).toBe(10);
      });

      it('rejects cancelling after the event started (409)', async () => {
        api.ctx.clock.set(daysFromNow(7));
        const res = await api.http.post(`/api/bookings/${bookingId}/cancel`).set(...alice.auth);
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('EVENT_STARTED');
      });

      it('returns 404 for an unknown booking', async () => {
        const res = await api.http.post('/api/bookings/missing/cancel').set(...alice.auth);
        expect(res.status).toBe(404);
      });
    });
  });
});
