import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { Request, Response, NextFunction } from 'express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  
  // Habilitar CORS PRIMERO
  app.enableCors({
    origin: true,
    credentials: true,
  });
  
  // Prefijo global para todas las rutas API
  app.setGlobalPrefix('api');
  
  // Validación global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  
  // Servir archivos estáticos del frontend (referencia estática)
  const frontendPath = join(__dirname, '..', '..', 'frontend-static');
  app.useStaticAssets(frontendPath, {
    prefix: '/',
    index: false,
  });
  
  // Ruta catch-all para servir index.html en rutas que no sean API
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Si es una ruta de API, pasar al siguiente middleware (controladores)
    if (req.path.startsWith('/api')) {
      return next();
    }
    // Si la ruta no tiene extensión (no es un archivo estático), servir index.html
    if (!req.path.includes('.')) {
      return res.sendFile(join(frontendPath, 'index.html'));
    }
    // Para archivos estáticos, continuar
    next();
  });
  
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Aplicación POS corriendo en: http://localhost:${port}`);
  console.log(`📊 API disponible en: http://localhost:${port}/api`);
  console.log(`🌐 Frontend disponible en: http://localhost:${port}/`);
  console.log(`🔍 Endpoint de login: POST http://localhost:${port}/api/auth/login`);
  console.log(`🔍 Endpoint de login (GET para prueba): http://localhost:${port}/api/auth/login`);
}
bootstrap();
