import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { WinstonModule } from 'nest-winston';
import { AuthModule } from './auth/auth.module';
import { SitesModule } from './sites/sites.module';
import { SessionsModule } from './sessions/sessions.module';
import { WalletModule } from './wallet/wallet.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { ExternalPaymentModule } from './external-payment/external-payment.module';
import { SettlementsModule } from './settlements/settlements.module';
import { loggerConfig } from './common/config/logger.config';
import { mongooseLoggerPlugin } from './common/plugins/mongoose-logger.plugin';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    WinstonModule.forRoot(loggerConfig),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri:
          config.get<string>('MONGODB_URI') ||
          'mongodb://localhost:27017/partner-wallet-portal',
        connectionFactory: (connection: Connection) => {
          connection.plugin(mongooseLoggerPlugin);
          return connection;
        },
      }),
    }),
    AuthModule,
    SitesModule,
    SessionsModule,
    WalletModule,
    WebhooksModule,
    ExternalPaymentModule,
    SettlementsModule,
  ],
})
export class AppModule {}
