const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');

const openapiSpec = require('./docs/openapi');
const authRouter = require('./routers/authrouter');
const usersRouter = require('./routers/usersrouter');
const blogRouter = require('./routers/blogrouter');
const wishlistRouter = require('./routers/wishlistrouter');
const adminRouter = require('./routers/adminrouter');
const crmRouter = require('./routers/crmrouter');
const { apiLimiter } = require('./middleware/rateLimiter');
const { createCsrfGuard } = require('./middleware/csrfGuard');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { createHttpError } = require('./utils/helpers');

const app = express();

if (process.env.TRUST_PROXY) {
  const trustValue =
    process.env.TRUST_PROXY === 'true'
      ? 1
      : Number.isNaN(Number(process.env.TRUST_PROXY))
        ? process.env.TRUST_PROXY
        : Number(process.env.TRUST_PROXY);
  app.set('trust proxy', trustValue);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (
  process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(createHttpError(403, `Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));

app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

app.use('/api', apiLimiter);
app.use('/api', createCsrfGuard(allowedOrigins));

const shouldExposeDocs =
  process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true';
if (shouldExposeDocs) {
  app.get('/api/docs.json', (req, res) => {
    res.json(openapiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
}

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/blogs', blogRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/admin', adminRouter);
app.use('/api/crm', crmRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
