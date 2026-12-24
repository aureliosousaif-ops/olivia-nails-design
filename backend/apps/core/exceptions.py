"""Formato único de erro da API: {"code": "...", "message": "...", "fields": {...}}."""

from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.views import exception_handler


class BusinessError(APIException):
    """Regra de negócio violada (horário ocupado, prazo de remarcação etc.)."""

    status_code = status.HTTP_409_CONFLICT
    default_code = "business_rule"

    def __init__(self, message: str, code: str = "business_rule", http_status: int | None = None):
        super().__init__(detail=message, code=code)
        if http_status:
            self.status_code = http_status


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None
    if isinstance(exc, ValidationError):
        detail = exc.detail
        fields = detail if isinstance(detail, dict) else {}
        flat = {k: (v[0] if isinstance(v, list) and v else v) for k, v in fields.items()}
        message = next((str(v) for v in flat.values()), None) or (str(detail[0]) if isinstance(detail, list) and detail else "Dados inválidos")
        response.data = {"code": "invalid", "message": message, "fields": {k: str(v) for k, v in flat.items()}}
    else:
        detail = getattr(exc, "detail", "Erro")
        code = detail.code if hasattr(detail, "code") else getattr(exc, "default_code", "error")
        response.data = {"code": str(code), "message": str(detail), "fields": {}}
    return response
