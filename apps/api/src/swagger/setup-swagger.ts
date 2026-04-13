import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';

function basicAuthMiddleware(user: string, password: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Basic ')) {
      res.setHeader('WWW-Authenticate', 'Basic realm="API docs"');
      res.status(401).send('Authentication required');
      return;
    }
    let decoded: string;
    try {
      decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    } catch {
      res.status(401).send('Unauthorized');
      return;
    }
    const colon = decoded.indexOf(':');
    const u = colon === -1 ? decoded : decoded.slice(0, colon);
    const p = colon === -1 ? '' : decoded.slice(colon + 1);
    if (u !== user || p !== password) {
      res.status(401).send('Unauthorized');
      return;
    }
    next();
  };
}

/**
 * OpenAPI + Swagger UI. Disabled when `SWAGGER_ENABLED=false`.
 * Optional `SWAGGER_BASIC_AUTH_USER` + `SWAGGER_BASIC_AUTH_PASSWORD` protect `/docs` (e.g. with VPN).
 */
export function setupSwagger(app: INestApplication): void {
  if (process.env.SWAGGER_ENABLED === 'false') {
    return;
  }

  const path = (process.env.SWAGGER_PATH || 'docs').replace(/^\/+/, '');
  const basicUser = process.env.SWAGGER_BASIC_AUTH_USER;
  const basicPass = process.env.SWAGGER_BASIC_AUTH_PASSWORD;

  const httpAdapter = app.getHttpAdapter();
  const server = httpAdapter.getInstance() as {
    use: (route: string, ...handlers: unknown[]) => void;
  };

  if (basicUser && basicPass) {
    server.use(`/${path}`, basicAuthMiddleware(basicUser, basicPass));
  }

  const config = new DocumentBuilder()
    .setTitle('TrySpecta API')
    .setDescription(
      'Catalog, cart (guest), and authenticated user endpoints. ' +
        'Use **Authorize** with a Bearer JWT for `/users/me`. ' +
        'Cart endpoints require the `x-guest-id` header.',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'HS256 JWT with `sub` = user id. Signed with `INTERNAL_API_JWT_SECRET` (minted by the BFF).',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(path, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
    customSiteTitle: 'TrySpecta API',
  });
}
