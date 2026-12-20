import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RedisModule } from './redis/redis.module';
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { PaymentsModule } from './payments/payments.module';
import { ShippingModule } from './shipping/shipping.module';
import { OrdersModule } from './orders/orders.module';
import { InquiriesModule } from './inquiries/inquiries.module';
import { R2Module } from './r2/r2.module';
import { CouponsModule } from './coupons/coupons.module';
import { ContentModule } from './content/content.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    MongooseModule.forRootAsync({
      useFactory: () => {
        const uri = (process.env.MONGODB_URI || '').trim();
        if (!uri) {
          if (process.env.NODE_ENV === 'production') {
            throw new Error('MONGODB_URI environment variable must be set in production.');
          }
          return {
            uri: 'mongodb://localhost:27017/sensein',
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 30000,
          };
        }
        return {
          uri,
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 5000,
          socketTimeoutMS: 30000,
        };
      },
    }),
    R2Module,
    RedisModule,
    MailModule,
    AuthModule,
    ProductsModule,
    PaymentsModule,
    ShippingModule,
    OrdersModule,
    InquiriesModule,
    CouponsModule,
    ContentModule,
  ],
})
export class AppModule {}
