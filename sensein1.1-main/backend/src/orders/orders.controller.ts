import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
  Logger,
  Req,
  Optional,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  UpdateAdminVisibilityDto,
  UpdateOrderDetailsDto,
  UpdateOrderStatusDto,
} from './orders.dto';
import { AdminGuard } from '../auth/admin.guard';
import { UserGuard } from '../auth/user.guard';
import { PaymentsService } from '../payments/payments.service';

@ApiTags('Orders')
@Controller(['orders', 'api/orders'])
export class OrdersController {
  private readonly logger = new Logger(OrdersController.name);
  constructor(
    private readonly ordersService: OrdersService,
    @Optional() private readonly paymentsService?: PaymentsService,
  ) {}

  @Post()
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create manual order (Admin only — customer orders must verify through Cashfree)' })
  @ApiResponse({ status: 201, description: 'Order created and stored in MongoDB' })
  async create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get()
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all orders from MongoDB with server-side search and filtering (Admin Console)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'includeHidden', required: false })
  async findAll(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('includeHidden') includeHidden?: string,
  ) {
    await this.paymentsService?.runAutoReconcileIfDue({ timeoutMs: 3500 });
    const res = await this.ordersService.findAll({
      search,
      status,
      includeHidden: includeHidden === 'true',
    });
    return res;
  }

  @Patch('admin-visibility')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hide or restore order history in Admin Panel without deleting from database' })
  async updateAdminVisibility(@Body() dto: UpdateAdminVisibilityDto) {
    return this.ordersService.setAdminVisibility(dto.ids, dto.hidden);
  }

  @Get('user/:userIdOrEmail')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all orders for the authenticated user (or Admin)' })
  async findByUser(@Param('userIdOrEmail') userIdOrEmail: string, @Req() req: any) {
    const cleanTarget = String(userIdOrEmail || '').trim().toLowerCase();
    const authEmail = String(req?.authUser?.email || '').trim().toLowerCase();
    const authSub = String(req?.authUser?.sub || '').trim().toLowerCase();

    if (!req?.isAdmin && cleanTarget !== authEmail && cleanTarget !== authSub) {
      throw new ForbiddenException('You can only access your own order history.');
    }

    if (this.paymentsService) {
      await Promise.race([
        this.paymentsService.syncPendingForUser(userIdOrEmail),
        new Promise<void>((resolve) => setTimeout(resolve, 2500)),
      ]).catch(() => undefined);
    }
    return this.ordersService.findByUser(userIdOrEmail);
  }

  @Get(':idOrNumber/shipment')
  @UseGuards(UserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get live Delhivery shipment dossier for an authorized order' })
  async getShipment(@Param('idOrNumber') idOrNumber: string, @Req() req: any) {
    return this.ordersService.getShipmentForActor(idOrNumber, req?.authUser, Boolean(req?.isAdmin));
  }

  @Get(':idOrNumber')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get order details by order ID or Order Number from MongoDB' })
  async findOne(@Param('idOrNumber') idOrNumber: string) {
    return this.ordersService.findOne(idOrNumber);
  }

  @Patch(':idOrNumber/details')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update verified customer shipping address and items before dispatch (Admin Console)' })
  async updateDetails(
    @Param('idOrNumber') idOrNumber: string,
    @Body() dto: UpdateOrderDetailsDto,
  ) {
    return this.ordersService.updateOrderDetails(idOrNumber, dto);
  }

  @Patch(':idOrNumber/status')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update order status in MongoDB Atlas' })
  async updateStatus(
    @Param('idOrNumber') idOrNumber: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(idOrNumber, dto.status);
  }

  @Post(':idOrNumber/generate-awb')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Explicitly confirm-check and generate Delhivery AWB ID for an order' })
  async generateAwb(@Param('idOrNumber') idOrNumber: string) {
    return this.ordersService.generateAwb(idOrNumber);
  }
}
