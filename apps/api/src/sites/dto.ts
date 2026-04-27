import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { SUPPORTED_NETWORKS, SupportedNetwork } from '../common/networks';

export class CreateSiteDto {
  @IsString()
  @MaxLength(40)
  code: string;

  @IsString()
  @MaxLength(120)
  name: string;

  @IsString()
  @MaxLength(80)
  username: string;

  @IsString()
  @MinLength(12)
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subdomain?: string;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_NETWORKS)
  defaultNetwork?: SupportedNetwork;
}

export class UpdateSiteDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(12)
  password?: string;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_NETWORKS)
  defaultNetwork?: SupportedNetwork;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateOwnWalletsDto {
  @IsOptional()
  @IsString()
  tronWalletAddress?: string;

  @IsOptional()
  @IsString()
  evmSettlementWalletAddress?: string;
}
