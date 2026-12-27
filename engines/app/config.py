from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration lue depuis l'environnement ou le fichier .env."""

    model_config = SettingsConfigDict(
        env_file=".env", env_prefix="ENGINE_", extra="ignore"
    )

    app_name: str = "PROTEK - Moteur de calcul"
    version: str = "0.1.0"
    env: str = "development"
    log_level: str = "INFO"

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()