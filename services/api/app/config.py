from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://phuong:phuong@localhost:5434/phuong"
    # Để trống = mọi route /admin trả 401 (fail closed).
    admin_api_token: str = ""

    s3_endpoint: str = ""
    s3_bucket: str = ""
    s3_access_key: str = ""
    s3_secret_key: str = ""
    s3_public_base_url: str = ""

    web_revalidate_url: str = ""
    revalidate_secret: str = ""

    cors_origins: str = "http://localhost:3000,http://localhost:3001"
    view_salt: str = "change-me"
    # Chỉ bật khi API nằm sau reverse proxy đáng tin (lấy IP từ X-Forwarded-For).
    trust_proxy: bool = False
    run_scheduler: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
