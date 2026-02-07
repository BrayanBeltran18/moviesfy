class MovieAppError extends Error {
    constructor(message, type = 'APP_ERROR') {
        super(message);
        this.name = 'MovieAppError';
        this.type = type;
        this.timestamp = new Date().toISOString();
    }
}

class NetworkError extends MovieAppError {
    constructor(message = 'Error de conexión') {
        super(message, 'NETWORK_ERROR');
    }
}

class APIError extends MovieAppError {
    constructor(message, statusCode) {
        super(message, 'API_ERROR');
        this.statusCode = statusCode;
    }
}

class ValidationError extends MovieAppError {
    constructor(message) {
        super(message, 'VALIDATION_ERROR');
    }
}

export { MovieAppError, NetworkError, APIError, ValidationError };
