import { HydratedDocument } from 'mongoose';
export type CounterDocument = HydratedDocument<Counter>;
export declare class Counter {
    key: string;
    value: number;
}
export declare const CounterSchema: import("mongoose").Schema<Counter, import("mongoose").Model<Counter, any, any, any, import("mongoose").Document<unknown, any, Counter, any, {}> & Counter & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Counter, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<Counter>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<Counter> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
