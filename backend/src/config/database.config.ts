import { ConfigService } from "@nestjs/config";
import { TypeOrmModuleOptions } from "@nestjs/typeorm";
import { resolveDatabaseSsl } from "./database-ssl.util";

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const dbHost = configService.get<string>("DB_HOST");
  const dbSsl = resolveDatabaseSsl(dbHost, configService.get<string>("DB_SSL"));

  return {
    type: "postgres",
    host: dbHost,
    port: configService.get<number>("DB_PORT"),
    database: configService.get<string>("DB_NAME"),
    username: configService.get<string>("DB_USER"),
    password: configService.get<string>("DB_PASS"),
    synchronize: false,
    migrationsRun: false,
    logging: configService.get<string>("DB_LOGGING") === "true",
    entities: [__dirname + "/../**/*.entity{.ts,.js}"],
    migrations: [__dirname + "/../database/migrations/*{.ts,.js}"],
    autoLoadEntities: true,
    ssl: dbSsl ? { rejectUnauthorized: false } : false,
  };
};
