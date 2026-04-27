export type AuthUser = {
    sub: string;
    username: string;
    role: string;
    siteCode?: string;
};
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
