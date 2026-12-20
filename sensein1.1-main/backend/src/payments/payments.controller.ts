import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Headers,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import {
  CreateOrderDto,
  ReconcileSettledDto,
  RecoverOrderDto,
  VerifyPaymentDto,
} from './payments.dto';
import { AdminGuard } from '../auth/admin.guard';
import { tryExtractAuthUser } from '../auth/user.guard';
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard';

@ApiTags('Payments')
@Controller(['payments', 'api/payments'])
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create-order')
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 600, 'payments_create_order')
  @ApiOperation({ summary: 'Create Cashfree payment order & session in INR' })
  @ApiResponse({
    status: 200,
    description: 'Order created with Cashfree Order ID and Payment Session ID',
  })
  async createOrder(@Body() dto: CreateOrderDto, @Req() req: any) {
    const authCtx = tryExtractAuthUser(req);
    return this.paymentsService.createOrder(dto, authCtx.user);
  }

  @Post('verify')
  @UseGuards(RateLimitGuard)
  @RateLimit(30, 600, 'payments_verify')
  @ApiOperation({ summary: 'Verify Cashfree order & payment status via Cashfree API' })
  @ApiResponse({ status: 200, description: 'Cashfree payment verified' })
  async verifyPayment(@Body() dto: VerifyPaymentDto, @Req() req: any) {
    const authCtx = tryExtractAuthUser(req);
    return this.paymentsService.verifyPayment(dto, authCtx);
  }

  @Get(':paymentId/details')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Retrieve verified Cashfree payment transaction details (Admin Console)',
  })
  async getPaymentDetails(@Param('paymentId') paymentId: string) {
    return this.paymentsService.getPaymentDetails(paymentId);
  }

  @Post('recover')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Recover a PAID Cashfree order into MongoDB idempotently' })
  async recoverOrder(@Body() dto: RecoverOrderDto) {
    return this.paymentsService.recoverOrderByCashfreeId(
      dto.cashfreeOrderId,
      dto.overrideDraft,
    );
  }

  @Post('reconcile-settled')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reconcile recent settled Cashfree payments against website orders' })
  async reconcileSettled(@Body() dto: ReconcileSettledDto) {
    return this.paymentsService.reconcileSettledOrders(dto?.days ?? 14);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Cashfree payment events webhook listener' })
  async handleWebhook(
    @Req() req: any,
    @Body() body: any,
    @Headers('x-webhook-signature') signature: string,
    @Headers('x-webhook-timestamp') timestamp: string,
  ) {
    const rawBody = Buffer.isBuffer(req?.rawBody)
      ? req.rawBody.toString('utf8')
      : typeof req?.rawBody === 'string'
      ? req.rawBody
      : typeof body === 'string'
      ? body
      : JSON.stringify(body || {});
    return this.paymentsService.handleWebhook(rawBody, body, signature, timestamp);
  }
}
