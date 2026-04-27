import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_PAGE_LIMIT = 100;
export const MAX_PAGE_LIMIT = 200;

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_LIMIT)
  limit?: number;
}

type PaginationInput = {
  page?: number;
  limit?: number;
};

export function resolvePagination(
  input: PaginationInput,
  defaultLimit = DEFAULT_PAGE_LIMIT,
) {
  const page = input.page || 1;
  const limit = input.limit || defaultLimit;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function paginated<T>(
  items: T[],
  input: { page: number; limit: number; total: number },
) {
  return {
    items,
    total: input.total,
    page: input.page,
    limit: input.limit,
    totalPages: Math.max(1, Math.ceil(input.total / input.limit)),
  };
}
