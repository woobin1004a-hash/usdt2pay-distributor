import { HydratedDocument } from 'mongoose';
import { UserRole } from '../../common/roles';
export type AdminUserDocument = HydratedDocument<AdminUser>;
export declare class AdminUser {
    username: string;
    passwordHash: string;
    role: UserRole;
}
export declare const AdminUserSchema: import("mongoose").Schema<AdminUser, import("mongoose").Model<AdminUser, any, any, any, import("mongoose").Document<unknown, any, AdminUser, any, {}> & AdminUser & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, AdminUser, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<AdminUser>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<AdminUser> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
