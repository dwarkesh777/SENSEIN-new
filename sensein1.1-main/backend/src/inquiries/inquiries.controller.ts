import { Controller, Post, Body, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { InquiriesService } from './inquiries.service';
import { CreateBulkInquiryDto, UpdateInquiryStatusDto } from './inquiries.dto';
import { AdminGuard } from '../auth/admin.guard';
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard';

@ApiTags('Corporate Inquiries')
@Controller(['inquiries', 'api/inquiries'])
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post('bulk')
  @UseGuards(RateLimitGuard)
  @RateLimit(5, 900, 'inquiries_bulk_create')
  @ApiOperation({ summary: 'Submit corporate and wholesale partnership inquiry' })
  @ApiResponse({ status: 201, description: 'Inquiry received and saved to MongoDB' })
  async create(@Body() dto: CreateBulkInquiryDto) {
    return this.inquiriesService.create(dto);
  }

  @Get('bulk')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all corporate wholesale inquiries from MongoDB (Admin)' })
  async findAll() {
    return this.inquiriesService.findAll();
  }

  @Patch('bulk/:idOrRef/status')
  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update status of wholesale inquiry in MongoDB (Admin)' })
  async updateStatus(
    @Param('idOrRef') idOrRef: string,
    @Body() dto: UpdateInquiryStatusDto,
  ) {
    return this.inquiriesService.updateStatus(idOrRef, dto.status);
  }
}
