import {
  IsEmail,
  IsDateString,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';
import { SUPPORTED_NETWORKS, SupportedNetwork } from '../common/networks';
import { PaginationQueryDto } from '../common/pagination';
import { LocalSessionStatus } from '../database/schemas/payment-session.schema';

export class CreatePortalSessionDto {
  @IsString()
  @MaxLength(40)
  siteCode: string;

  @IsString()
  @MaxLength(100)
  orderRef: string;

  @IsNumber()
  @Min(0.000001)
  amount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  fiatAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  fiatCurrency?: string;

  @IsString()
  @MaxLength(120)
  partnerShopperIdentifier: string;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_NETWORKS)
  @MaxLength(20)
  preferredNetwork?: SupportedNetwork;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  buyerName?: string;

  @IsOptional()
  @IsUrl()
  redirectUrl?: string;

  @IsOptional()
  @IsEmail()
  shopperEmail?: string;
}

export class CreatePublicPaySessionDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  orderRef?: string;

  @IsNumber()
  @Min(0.000001)
  amount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  fiatAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  fiatCurrency?: string;

  @IsString()
  @MaxLength(120)
  buyerName: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  partnerShopperIdentifier?: string;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_NETWORKS)
  @MaxLength(20)
  preferredNetwork?: SupportedNetwork;

  @IsOptional()
  @IsEmail()
  shopperEmail?: string;
}

export class SessionListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  siteCode?: string;

  @IsOptional()
  @IsEnum(LocalSessionStatus)
  status?: LocalSessionStatus;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;
}
