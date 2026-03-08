"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.errorHandler = errorHandler;
exports.handleAppError = handleAppError;
function errorHandler(err, _req, res, _next) {
    console.error('[Error]', err.message, err.stack);
    if (res.headersSent)
        return;
    res.status(500).json({
        message: '服务开了个小差，稍后再试~',
        ...(process.env.NODE_ENV === 'development' && { detail: err.message }),
    });
}
class AppError extends Error {
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'AppError';
    }
}
exports.AppError = AppError;
function handleAppError(err, _req, res, next) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ message: err.message });
    }
    next(err);
}
//# sourceMappingURL=errorHandler.js.map