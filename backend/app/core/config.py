# from pathlib import Path

# from pydantic_settings import BaseSettings, SettingsConfigDict


# BASE_DIR = Path(__file__).resolve().parents[2]


# class Settings(BaseSettings):

#     database_url: str

#     upload_dir: str = "uploads"

#     gemini_api_key: str = ""

#     gemini_model: str = "gemini-flash-latest"

#     model_config = SettingsConfigDict(
#         env_file=BASE_DIR / ".env",
#         env_file_encoding="utf-8",
#         extra="ignore",
#     )


# settings = Settings()


from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):

    database_url: str

    upload_dir: str = "uploads"

    gemini_api_key: str = ""

    gemini_model: str = "gemini-flash-latest"
    

    # Authentication settings
    jwt_secret_key: str

    jwt_algorithm: str = "HS256"

    access_token_expire_minutes: int = 30

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Email / SMTP settings
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""


settings = Settings()
