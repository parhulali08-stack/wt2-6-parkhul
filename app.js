import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import pagesRoutes from './routes/pages.routes.js';
import tripsRoutes from './routes/trips.routes.js';
import calculatorRoutes from './routes/calculator.routes.js';
import apiRoutes from './routes/api.routes.js';
import apiTripsRoutes from './routes/api.trips.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger);

app.locals.studentName = 'Parkhul Ali';
app.locals.studentId = '253331';
app.locals.variantName = 'Variant 6: Travel Planner (Road-Trip Cost Calculator)';

app.use('/', pagesRoutes);
app.use('/trips', tripsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

app.use(notFound);
app.use('/api', apiTripsRoutes);
app.use(errorHandler);

export default app;
