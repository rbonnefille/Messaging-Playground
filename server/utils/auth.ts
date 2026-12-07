import type { Request, Response } from 'express';
import Jwt from '../models/Jwt.js';
import { hasSuncoCredentials } from '../config/features.js';
const {
    ZENDESK_SUBDOMAIN: zendeskSubdomain,
} = process.env;

const allowedOrigins: (string | undefined)[] = [
    'localhost:5173',
    'localhost:3000',
    '127.0.0.1',
    `${zendeskSubdomain}.zendesk.com`,
    `${zendeskSubdomain}.zendesk.com/hc`,
];

const returnToken = async (req: Request, res: Response): Promise<void> => {
    if (hasSuncoCredentials) {
        const { host } = req.headers || {};
        if (
            !allowedOrigins.some(
                (origin) => typeof origin === 'string' && typeof host === 'string' && host.startsWith(origin)
            )
        ) {
            console.log(`Request received from ${host}`);
            res.status(403).json({ error: 'Forbidden' });
            return;
        }
        if (!req.body || Object.keys(req.body).length === 0) {
            res.status(400).send('Bad Request - Body needs to be provided');
            return;
        }
        const { external_id, name, email, emailVerified, brand_id } = req.body;
        if (brand_id !== undefined && typeof brand_id !== 'string') {
            res.status(400).json({ error: 'brand_id must be a string' });
            return;
        }
        const jwt = new Jwt(external_id, name, email, emailVerified, brand_id);
        const jwtToken = jwt.signJwt();
        const parts = jwtToken.split('.');
        console.log(
            `----------------------------------------Encoded JWT---------------------------------------- \n`
        );
        console.log(`JWT Token generated: ${jwtToken}`);
        console.log(
            `----------------------------------------Decoded JWT---------------------------------------- \n`
        );
        console.log(JSON.parse(`${Buffer.from(parts[1], 'base64').toString()} \n`));
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.json({ token: jwtToken });
    } else {
        res.status(503).json({ error: 'Sunco credentials not configured' });
    }
};

export default returnToken;
