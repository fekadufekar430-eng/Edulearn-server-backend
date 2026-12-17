// Define environment variables that must be provided before the application starts.
const required = ['DB_HOST', 'DB_NAME', 'DB_USER'];

// Stop application startup if any required environment variable is missing.
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

// Determine the current application environment.
const nodeEnv = process.env.NODE_ENV || 'development';

// Load email service configuration (supports both Gmail App Password and Resend).
const rawEmailProvider = (process.env.EMAIL_PROVIDER || 'auto').trim().toLowerCase();
const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
const gmail = {
  user: (process.env.GMAIL_USER || process.env.GMAIL_SENDER || '').trim(),
  // Google displays App Passwords in 4-char groups with spaces; strip spaces automatically.
  appPassword: (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim()
};

const hasResend = Boolean(resendApiKey && (process.env.EMAIL_FROM || '').trim());
const hasGmail = Boolean(gmail.user && gmail.appPassword);

let emailProvider = 'none';
if (rawEmailProvider === 'resend') {
  emailProvider = 'resend';
} else if (rawEmailProvider === 'gmail') {
  emailProvider = 'gmail';
} else if (hasGmail) {
  emailProvider = 'gmail';
} else if (hasResend) {
  emailProvider = 'resend';
}

const emailFrom = (
  process.env.EMAIL_FROM ||
  (gmail.user ? `EduLearn <${gmail.user}>` : '')
).trim();

// Configure the frontend base URL and remove trailing slashes.
const frontendBaseUrl = (
  process.env.FRONTEND_BASE_URL || 'http://localhost:5173'
).replace(/\/+$/, '');

// Load Cloudinary credentials for file uploads.
const cloudinary = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  apiKey: process.env.CLOUDINARY_API_KEY || '',
  apiSecret: process.env.CLOUDINARY_API_SECRET || ''
};

// Require complete Cloudinary configuration in production.
if (
  nodeEnv === 'production' &&
  (!cloudinary.cloudName ||
    !cloudinary.apiKey ||
    !cloudinary.apiSecret)
) {
  throw new Error(
    'Cloudinary configuration is required in production.'
  );
}

// Require at least one configured email provider (Gmail or Resend) in production.
if (nodeEnv === 'production') {
  if (emailProvider === 'resend' && !hasResend) {
    throw new Error('RESEND_API_KEY and EMAIL_FROM are required when EMAIL_PROVIDER=resend.');
  }
  if (emailProvider === 'gmail' && !hasGmail) {
    throw new Error('GMAIL_USER and GMAIL_APP_PASSWORD are required when EMAIL_PROVIDER=gmail.');
  }
  if (emailProvider === 'none') {
    throw new Error(
      'Configure either Gmail (GMAIL_USER + GMAIL_APP_PASSWORD) or Resend (RESEND_API_KEY + EMAIL_FROM) in production.'
    );
  }
}

// Load the shared secret used to authenticate the isolated evaluator worker.
const evaluatorSharedSecret =
  process.env.EVALUATOR_SHARED_SECRET || '';

// Require a sufficiently long evaluator secret in production.
if (
  nodeEnv === 'production' &&
  evaluatorSharedSecret.length < 32
) {
  throw new Error(
    'EVALUATOR_SHARED_SECRET must contain at least 32 characters in production.'
  );
}

// Enable returning one-time tokens only when explicitly configured.
const devReturnTokens =
  process.env.DEV_RETURN_ONE_TIME_TOKENS === 'true';

// Prevent development token exposure in production.
if (nodeEnv === 'production' && devReturnTokens) {
  throw new Error(
    'DEV_RETURN_ONE_TIME_TOKENS must be false in production.'
  );
}

// Load allowed frontend origins for CORS configuration.
const origins = (
  process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://localhost:5174'
)
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

// Load optional AI Tutor provider configuration (never blocks server startup if unset).
const configuredAiModel = (process.env.AI_MODEL || '').trim();
const resolvedAiModel =
  !configuredAiModel || configuredAiModel === 'gemini-2.5-flash'
    ? 'gemini-3.5-flash-lite'
    : configuredAiModel;

const ai = {
  apiKey: (process.env.AI_API_KEY || '').trim(),
  apiUrl: (
    process.env.AI_API_URL ||
    'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
  ).trim(),
  model: resolvedAiModel,
  rateLimitPerHour: Math.max(5, Number(process.env.AI_RATE_LIMIT_PER_HOUR || 30))
};

// Load optional Google OAuth Sign-In configuration (never blocks startup if unset).
const google = {
  clientId: (process.env.GOOGLE_CLIENT_ID || '').trim()
};

// Export an immutable configuration object for the application.
module.exports = Object.freeze({
  // Email service settings.
  emailProvider,
  resendApiKey,
  gmail: Object.freeze(gmail),
  emailFrom,
  frontendBaseUrl,

  // Cloudinary settings.
  cloudinary: Object.freeze(cloudinary),

  // AI Tutor settings.
  ai: Object.freeze(ai),

  // Google OAuth settings.
  google: Object.freeze(google),

  // Application environment settings.
  nodeEnv,
  isProduction: nodeEnv === 'production',

  // Server and API settings.
  port: Number(process.env.PORT || 5000),
  apiPrefix: process.env.API_PREFIX || '/api',

  // Allowed frontend origins.
  frontendOrigins: origins,

  // MySQL database connection settings.
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    connectionLimit: Number(
      process.env.DB_CONNECTION_LIMIT || 10
    ),
    queueLimit: Number(process.env.DB_QUEUE_LIMIT || 0)
  },

  // Configure the bcrypt password hashing cost factor.
  bcryptRounds: Math.min(
    14,
    Math.max(10, Number(process.env.BCRYPT_ROUNDS || 12))
  ),

  // Set the minimum session lifetime to 15 minutes.
  sessionLifetimeMinutes: Math.max(
    15,
    Number(process.env.SESSION_LIFETIME_MINUTES || 120)
  ),

  // Keep authentication token size between 32 and 64 bytes.
  authTokenBytes: Math.min(
    64,
    Math.max(32, Number(process.env.AUTH_TOKEN_BYTES || 32))
  ),

  // Evaluator worker authentication secret.
  evaluatorSharedSecret,

  // Development-only one-time token response setting.
  devReturnTokens
});