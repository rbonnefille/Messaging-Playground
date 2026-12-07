import './config/env.js';
import express from 'express';
import * as helmet from 'helmet';
import cors from 'cors';
import routes from './routes/index.js';
import { getBrandSnapshot } from './utils/brandCache.js';
import loggerMiddleware from './utils/logger.js';
import { features } from './config/features.ts';

const { PORT: port } = process.env;
const defaultPort = 3000;

const app = express();
app.use(loggerMiddleware);
app.use(cors());
app.use(helmet.hidePoweredBy());
app.use(helmet.xssFilter());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(routes);

// Preload the brand snapshot cache on server start
// If no brands are cached, this will fetch them from the Zendesk APIand cache them on server start
if (features.zendeskApis) {
    void getBrandSnapshot();
}

app.listen(Number(port ?? defaultPort), () =>
    console.log(`Server is running on port ${port ?? defaultPort}`)
);
