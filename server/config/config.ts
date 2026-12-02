interface RequiredEnvVars {
  DATABASE_URL?: string;
  VIEWER_KEY_SECRET?: string;
  STORAGE_PROVIDER?: string; // Optional: 'cloudinary' (default), 'aws-s3', 'cloudflare-r2'
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
}

const requiredEnvVars: (keyof RequiredEnvVars)[] = [
  'DATABASE_URL',
  'VIEWER_KEY_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

// Only require Cloudinary env vars if Cloudinary is the selected provider
const storageProvider = process.env.STORAGE_PROVIDER?.toLowerCase() || 'cloudinary';
if (storageProvider === 'cloudinary') {
  requiredEnvVars.push('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET');
}

/**
 * Validates that all required environment variables are present
 * Exits the process if any are missing
 */
export function validateEnvConfig(): void {
  const missing: string[] = [];

  for (const envVar of requiredEnvVars) {
    const value = process.env[envVar];
    if (!value || value.trim() === '') {
      missing.push(envVar);
    }
  }

  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    console.error('');
    missing.forEach((variable) => {
      console.error(`   - ${variable}`);
    });
    console.error('');
    console.error('Please check your .env file and ensure all required variables are set.');
    console.error('See .env.example for reference.');
    process.exit(1);
  }

  const viewerKeySecret = process.env.VIEWER_KEY_SECRET?.trim() ?? '';
  if (viewerKeySecret.length < 32) {
    console.error('❌ VIEWER_KEY_SECRET must be at least 32 characters long.');
    console.error('   Generate one with: openssl rand -hex 32');
    process.exit(1);
  }

  console.log('✅ All required environment variables are set');
}

export const config = {
  server: {
    port: Number(process.env.PORT) || 8080,
    // Cloud Run requires binding to 0.0.0.0 (or :: for IPv6)
    host: process.env.HOST || '0.0.0.0',
    trustProxy: process.env.TRUST_PROXY === 'true',
    viewerKeySecret: process.env.VIEWER_KEY_SECRET?.trim() ?? '',
  },
  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((url) => url.trim())
      : ['http://localhost:5173'], // Default to localhost for development
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  },
  security: {
    helmet: {
      contentSecurityPolicy: false,
    },
  },
  listing: {
    expiryDays: Number(process.env.LISTING_EXPIRY_DAYS) || 30,
  },
  upload: {
    maxFileSize: 5 * 1024 * 1024, // 5MB
    maxFiles: 5,
    allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
    thumbnailWidth: 300,
    thumbnailHeight: 300,
    mainImageWidth: 1200,
    mainImageHeight: 800,
    quality: 80,
    folder: 'classified',
  },
  email: {
    enabled: process.env.EMAIL_ENABLED === 'true',
    provider: (process.env.EMAIL_PROVIDER || 'smtp') as 'smtp' | 'sendgrid',
    // SMTP configuration
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
    user: process.env.EMAIL_USER || '',
    password: process.env.EMAIL_PASSWORD || '',
    // SendGrid configuration
    sendgridApiKey: process.env.SENDGRID_API_KEY || '',
    // Common configuration
    from: process.env.EMAIL_FROM || '',
    to: process.env.EMAIL_TO || '', // Comma-separated list of recipients
  },
  cron: {
    dailyReportEnabled: process.env.CRON_DAILY_REPORT_ENABLED === 'true',
    dailyReportTime: process.env.CRON_DAILY_REPORT_TIME || '30 14 * * *', // Default: 8 PM IST (14:30 UTC)
    jobSecret: process.env.CRON_JOB_SECRET || '',
    inactiveDays: Number(process.env.LISTING_INACTIVE_DAYS) || 30,
    deleteDays: Number(process.env.LISTING_DELETE_DAYS) || 45,
  },
  firecrawl: {
    apiKey: process.env.FIRECRAWL_API_KEY || '',
    monthlyLimit: Number(process.env.FIRECRAWL_MONTHLY_LIMIT) || 950,
    maxItemsPerRun: Number(process.env.FIRECRAWL_MAX_ITEMS_PER_RUN) || 3,
  },
  crawler: {
    enabled: process.env.CRAWLER_ENABLED !== 'false',
    supportedSites: process.env.CRAWLER_SUPPORTED_SITES
      ? process.env.CRAWLER_SUPPORTED_SITES.split(',').map((s) => s.trim().toLowerCase())
      : ['olx'],
    showCrawledItems: process.env.SHOW_CRAWLED_ITEMS !== 'false',
    maxImagesPerListing: Number(process.env.CRAWLER_MAX_IMAGES_PER_LISTING) || 2,
  },
};
