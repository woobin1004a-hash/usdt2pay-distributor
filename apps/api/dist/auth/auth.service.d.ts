import { OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { AdminUser } from '../database/schemas/admin-user.schema';
import { Site } from '../database/schemas/site.schema';
import { UserRole } from '../common/roles';
import { LoginDto } from './dto';
export declare class AuthService implements OnApplicationBootstrap {
    private readonly adminModel;
    private readonly siteModel;
    private readonly jwtService;
    private readonly config;
    constructor(adminModel: Model<AdminUser>, siteModel: Model<Site>, jwtService: JwtService, config: ConfigService);
    onApplicationBootstrap(): Promise<void>;
    hashPassword(password: string): Promise<string>;
    createInitialAdmin(username: string, password: string): Promise<import("mongoose").Document<unknown, {}, AdminUser, {}, {}> & AdminUser & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    loginAdmin(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            sub: string;
            username: string;
            role: UserRole;
            siteCode?: string;
        };
    }>;
    loginSite(dto: LoginDto): Promise<{
        accessToken: string;
        user: {
            sub: string;
            username: string;
            role: UserRole;
            siteCode?: string;
        };
    }>;
    verifyCurrentPassword(input: {
        userId: string;
        role: UserRole;
        password?: string;
        siteCode?: string;
    }): Promise<void>;
    private issueToken;
}
