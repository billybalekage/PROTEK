class NormativeError(Exception):
    """Erreur métier du cœur de calcul (aucune dépendance à FastAPI)."""

    def __init__(self, code: str, message: str, reference: str | None = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.reference = reference