import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ENTITIES } from './data-source';

function buildTypeOrmOptions(config: ConfigService): TypeOrmModuleOptions {
  const driver = config.get<string>('DATABASE_DRIVER', 'sqljs');

  if (driver === 'sqlite') {
    return {
      type: 'sqlite',
      database: config.get<string>('DATABASE_PATH', './data/timeoff.db'),
      entities: ENTITIES,
      synchronize: true,
      logging: config.get<string>('LOG_LEVEL') === 'debug',
    };
  }

  return {
    type: 'sqljs',
    autoSave: false,
    entities: ENTITIES,
    synchronize: true,
    logging: config.get<string>('LOG_LEVEL') === 'debug',
  };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: buildTypeOrmOptions,
    }),
    TypeOrmModule.forFeature(ENTITIES),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
