import { Controller, Get, Param, Post, Body, Headers, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ShippingService, DelhiveryShipmentPayload } from './shipping.service';
import { AdminGuard } from '../auth/admin.guard';
import { UserGuard } from '../auth/user.guard';

@ApiTags('Delhivery Logistics & Shipping')
@Controller(['shipping', 'api/shipping'])
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Get('serviceability/:pincode')
  @ApiOperation({ summary: 'Check live PIN code serviceability via Delhivery API' })
  @ApiResponse({ status: 200, description: 'Serviceability details' })
  async checkServiceability(@Param('pincode') pincode: string) {
    return this.shippingService.checkServiceability(pincode);
  }

  @Post('create-shipment')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create Delhivery shipment, generate AWB and packing slip' })
  async createShipment(@Body() payload: DelhiveryShipmentPayload) {
    return this.shippingService.createShipment(payload);
  }

  @Get('track/:awb')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Track shipment status and live scans from Delhivery API' })
  async trackByAwb(@Param('awb') awb: string) {
    return this.shippingService.trackShipment(awb);
  }

  @Get('delhivery/track/:awb')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Track shipment status and live scans from Delhivery API' })
  async trackDelhiveryByAwb(@Param('awb') awb: string) {
    return this.shippingService.trackShipment(awb);
  }

  @Post('track')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Track shipment status (POST)' })
  async trackShipment(@Body('trackingNumber') trackingNumber: string) {
    return this.shippingService.trackShipment(trackingNumber || '');
  }

  @Post('request-pickup')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Schedule a Delhivery courier executive pickup' })
  async requestPickup(
    @Body('pickupDate') pickupDate?: string,
    @Body('expectedCount') expectedCount?: number,
  ) {
    return this.shippingService.requestPickup(pickupDate, expectedCount);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Receive real-time tracking updates from Delhivery Webhook' })
  async webhook(
    @Body() body: any,
    @Headers('x-webhook-secret') webhookSecret?: string,
    @Headers('x-delhivery-secret') delhiverySecret?: string,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.shippingService.handleWebhook(
      body,
      webhookSecret || delhiverySecret || authHeader,
    );
  }
}
