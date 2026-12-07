import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('FlagForge API (E2E)', () => {
  let app: INestApplication;

  const VALID_API_KEY = 'ff_prod_test_key_123456';
  const VALID_KEY_HASH = crypto.createHash('sha256').update(VALID_API_KEY).digest('hex');

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    environment: {
      findUnique: vi.fn(({ where }) =>
        where.apiKeyHash === VALID_KEY_HASH
          ? Promise.resolve({ id: 'env_1', projectId: 'proj_1', type: 'PRODUCTION' })
          : Promise.resolve(null),
      ),
    },
    featureFlag: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'flag_1',
        key: 'new-upi-checkout',
        enabled: true,
        rolloutPercentage: 0,
        rules: [
          {
            id: 'rule_1',
            attribute: 'plan',
            operator: 'IN',
            values: ['pro', 'enterprise'],
            priority: 1,
          },
        ],
      }),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / redirects to /docs', () => {
    return request(app.getHttpServer()).get('/').expect(302).expect('Location', '/docs');
  });

  it('GET /health returns 200 OK with db connected', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
        expect(res.body.db).toBe('connected');
      });
  });

  it('POST /api/evaluate rejects missing x-api-key with 401', () => {
    return request(app.getHttpServer())
      .post('/api/evaluate')
      .send({ flagKey: 'new-upi-checkout', userId: 'u1' })
      .expect(401);
  });

  it('POST /api/evaluate returns RULE_MATCH for matching pro user', () => {
    return request(app.getHttpServer())
      .post('/api/evaluate')
      .set('x-api-key', VALID_API_KEY)
      .send({ flagKey: 'new-upi-checkout', userId: 'u1', attributes: { plan: 'pro' } })
      .expect(200)
      .expect((res) => {
        expect(res.body.enabled).toBe(true);
        expect(res.body.reason).toBe('RULE_MATCH');
      });
  });
});