
class AppException(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        errors: list | None = None
    ):
        self.message = message
        self.status_code = status_code
        self.errors = errors
        super().__init__(message)


class NotFoundException(AppException):
    def __init__(self, message="Resource not found"):
        super().__init__(message, 404)


class UnauthorizedException(AppException):
    def __init__(self, message="Unauthorized"):
        super().__init__(message, 401)


class ForbiddenException(AppException):
    def __init__(self, message="Access forbidden"):
        super().__init__(message, 403)


class ConflictException(AppException):
    def __init__(self, message="Resource already exists"):
        super().__init__(message, 409)
