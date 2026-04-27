export declare const DEFAULT_PAGE_LIMIT = 100;
export declare const MAX_PAGE_LIMIT = 200;
export declare class PaginationQueryDto {
    page?: number;
    limit?: number;
}
type PaginationInput = {
    page?: number;
    limit?: number;
};
export declare function resolvePagination(input: PaginationInput, defaultLimit?: number): {
    page: number;
    limit: number;
    skip: number;
};
export declare function paginated<T>(items: T[], input: {
    page: number;
    limit: number;
    total: number;
}): {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
};
export {};
