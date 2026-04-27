import { AuthService } from './auth.service';
import { LoginDto } from './dto';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    adminLogin(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            sub: string;
            username: string;
            role: import("../common/roles").UserRole;
            siteCode?: string;
        };
    }>;
    siteLogin(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            sub: string;
            username: string;
            role: import("../common/roles").UserRole;
            siteCode?: string;
        };
    }>;
}
