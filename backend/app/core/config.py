from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
  model_config = SettingsConfigDict(
    env_file=".env",
    env_file_encoding="utf-8",
    extra="ignore"
  )

  #Database
  DATABASE_URL: str

  #Frontend
  VITE_FRONTEND_URL: str

  #Google auth
  GOOGLE_CLIENT_ID: str

  # JWT
  JWT_SECRET_KEY: str
  JWT_ALGORITHM: str = "HS256"
  ACCESS_TOKEN_EXPIRE_MINUTES: int
  REFRESH_TOKEN_EXPIRE_DAYS: int

  #Environment for production
  ENVIRONMENT: str

  # Fast2SMS WhatsApp
  FAST2SMS_API_KEY:str
  
  WHATSAPP_ALLOCATION_MESSAGE_ID: str
  WHATSAPP_INVOICE_MESSAGE_ID: str
  WHATSAPP_PAYMENT_MESSAGE_ID: str
  WHATSAPP_DUE_REMINDER_MESSAGE_ID: str

settings = Settings()