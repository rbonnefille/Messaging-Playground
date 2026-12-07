import pkg from 'jsonwebtoken';
const { sign } = pkg;

const { KEY_ID: keyId, KEY_SECRET: keySecret } = process.env;

interface JwtBody {
    scope: string;
    external_id: string | undefined;
    name?: string;
    email?: string;
    email_verified?: boolean;
    brand_id?: string;
    iat: number;
    exp: number;
}

export default class Jwt {
    external_id: string | undefined;
    name: string | undefined;
    email: string | undefined;
    email_verified: boolean | undefined;
    brand_id: string | undefined;
    expiry_time_in_seconds: number;
    defaultExpiry: number;
    nowInSeconds: number;
    expiry: number;
    body: JwtBody;

    constructor(
        external_id: string | undefined,
        name: string | undefined,
        email: string | undefined,
        emailVerified: boolean | undefined,
        brandId?: string
    ) {
        this.external_id = external_id;
        this.name = name;
        this.email = email;
        this.email_verified = emailVerified;
        this.brand_id = brandId;
        this.expiry_time_in_seconds = 604800; // 7 days in seconds
        this.defaultExpiry = 604800; // 7 days in seconds
        this.nowInSeconds = Math.floor(Date.now() / 1000);
        this.expiry = this.expiry_time_in_seconds || this.defaultExpiry;
        this.body = {
            scope: 'user',
            external_id: this.external_id,
            ...(this.name && { name: this.name }),
            ...(this.email && { email: this.email }),
            ...(this.email_verified && { email_verified: this.email_verified }),
            ...(this.brand_id !== undefined && { brand_id: this.brand_id }),
            iat: this.nowInSeconds,
            exp: this.nowInSeconds + this.expiry,
        };
    }
    signJwt(): string {
        return sign(this.body, keySecret as string, {
            header: {
                alg: 'HS256',
                typ: 'JWT',
                kid: keyId,
            },
        });
    }
}
