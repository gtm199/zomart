import os
import sys
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR.parent / ".env")
load_dotenv(BASE_DIR / ".env")


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


def env_list(name, default=""):
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


TESTING = len(sys.argv) > 1 and sys.argv[1] == "test"

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-insecure-change-me")
DEBUG = False
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

NEW_SHOPS_NEED_APPROVAL = env_bool("NEW_SHOPS_NEED_APPROVAL", False)
PAYMENT_CODE_PREFIX = os.environ.get("PAYMENT_CODE_PREFIX", "KP")

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework.authtoken",
    "drf_spectacular",
    "anymail",
    "apps.accounts",
    "apps.shops",
    "apps.subscriptions",
    "apps.catalog",
    "apps.inventory",
    "apps.customers",
    "apps.sales",
    "apps.suppliers",
    "apps.purchases",
    "apps.expenses",
    "apps.orders",
    "apps.retention",
    "channels",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

if env_bool("USE_SQLITE"):
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.environ.get("POSTGRES_DB", "grocery_saas"),
            "USER": os.environ.get("POSTGRES_USER", "grocery"),
            "PASSWORD": os.environ.get("POSTGRES_PASSWORD", "grocery_dev_password"),
            "HOST": os.environ.get("POSTGRES_HOST", "localhost"),
            "PORT": os.environ.get("POSTGRES_PORT", "5432"),
        }
    }

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-in"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = Path(os.environ.get("MEDIA_ROOT", BASE_DIR / "media"))
# Cloudinary cloud name (not a secret). Used to build image addresses from public IDs (barcodes); if empty, the
# cloud part of CLOUDINARY_URL is used. The API key/secret are never needed for addresses.
CLOUDINARY_CLOUD_NAME = os.environ.get("CLOUDINARY_CLOUD_NAME", "").strip()
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

_big = "100000/min"
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.TokenAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PAGINATION_CLASS": "core.pagination.StandardPagination",
    #"DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    "EXCEPTION_HANDLER": "core.handlers.api_exception_handler",
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": _big if TESTING else "60/min",
        "user": _big if TESTING else "600/min",
        "auth": _big if TESTING else "10/min",
        "login_user": _big if TESTING else "8/min",
        "image_sync": _big if TESTING else "120/min",   # admin image sync / re-check (each call checks <= 200)
    },
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Grocery Catalogue SaaS API",
    "DESCRIPTION": "Central catalogue + vendor-owned shops. Send 'Authorization: Token <key>' and 'X-Shop-ID: <id>'.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

# ---- email (password reset codes) ----
BREVO_API_KEY = os.environ.get("BREVO_API_KEY", "")
EMAIL_HOST = os.environ.get("EMAIL_HOST", "")

if BREVO_API_KEY:
    # Brevo over HTTPS (port 443). Works on Render's free plan, where SMTP ports are blocked.
    EMAIL_BACKEND = "anymail.backends.brevo.EmailBackend"
    ANYMAIL = {
        "BREVO_API_KEY": BREVO_API_KEY,
        "REQUESTS_TIMEOUT": 10,
    }
elif EMAIL_HOST:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
    EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
    EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
    EMAIL_USE_SSL = env_bool("EMAIL_USE_SSL", False)          # usually port 465
    EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", True) and not EMAIL_USE_SSL   # usually port 587
    EMAIL_TIMEOUT = 10
else:
    # Development: the email is printed in the server window instead of being sent.
    EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "Krimartt <no-reply@localhost>")

# ---- live tracking (WebSocket) ----
ASGI_APPLICATION = "config.asgi.application"
if os.environ.get("REDIS_URL"):   # only needed with more than one server process
    CHANNEL_LAYERS = {"default": {"BACKEND": "channels_redis.core.RedisChannelLayer",
                                  "CONFIG": {"hosts": [os.environ["REDIS_URL"]]}}}
else:
    CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}


# ---- data retention ----
RETENTION_CRON_TOKEN = os.environ.get("RETENTION_CRON_TOKEN", "")                          # the secret the daily scheduler sends
RETENTION_MAX_BILLS_PER_RUN = int(os.environ.get("RETENTION_MAX_BILLS_PER_RUN", "1000"))   # per shop, per day
RETENTION_EMAIL_MAX_BILLS = int(os.environ.get("RETENTION_EMAIL_MAX_BILLS", "5000"))

RETENTION_BATCH_ROWS = int(os.environ.get("RETENTION_BATCH_ROWS", "1000"))          # rows deleted at a time
RETENTION_MAX_ROWS_PER_RUN = int(os.environ.get("RETENTION_MAX_ROWS_PER_RUN", "5000"))   # per kind of data, per shop, per day
# Platform-wide logs (model, date column, days to keep). Add a line when you create a new log table:
# RETENTION_LOG_RULES = [("admin.LogEntry", "action_time", 90), ("accounts.PasswordResetCode", "created_at", 30)]