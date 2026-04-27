export interface RequestContextData {
    traceId: string;
    username: string;
}
export declare class RequestContext {
    private static readonly storage;
    static run(data: RequestContextData, callback: () => void): void;
    static getTraceId(): string;
    static getUsername(): string;
    static setUsername(username: string): void;
}
