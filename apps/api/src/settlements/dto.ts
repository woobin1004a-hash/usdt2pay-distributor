import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { SettlementStatus } from '../database/schemas/settlement-record.schema';

export class SettlementListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  siteCode?: string;

  @IsOptional()
  @IsEnum(SettlementStatus)
  status?: SettlementStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
