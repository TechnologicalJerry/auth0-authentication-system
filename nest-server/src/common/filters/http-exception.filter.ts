import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/app-error.util.js';
import { formatErrorResponse } from '../utils/response.util.js';
import { HTTP_STATUS } from '../constants/http-status.constants.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import { logger } from '../../services/logger.service.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = request.requestId || (request.headers['x-request-id'] as string) || '';
    const path = request.url;

    // 1. Handle custom AppError
    if (exception instanceof AppError) {
      if (!exception.isOperational) {
        logger.error({ err: exception, path, requestId }, 'Non-operational AppError encountered');
      } else {
        logger.warn({ err: exception.message, code: exception.code, path, requestId }, 'Operational error occurred');
      }

      const payload = formatErrorResponse(
        exception.message,
        exception.statusCode,
        exception.code,
        exception.details,
        path,
        requestId,
      );

      response.status(exception.statusCode).json(payload);
      return;
    }

    // 2. Handle Zod validation errors
    if (exception instanceof ZodError) {
      const formattedErrors = exception.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      }));

      logger.warn({ issues: formattedErrors, path, requestId }, 'Validation error occurred');

      const payload = formatErrorResponse(
        'Validation failed',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        formattedErrors,
        path,
        requestId,
      );

      response.status(HTTP_STATUS.BAD_REQUEST).json(payload);
      return;
    }

    // 3. Handle standard NestJS HttpException
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const message =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (exceptionResponse as any).message || exception.message;

      logger.warn({ err: message, status, path, requestId }, 'HttpException encountered');

      const errorCode =
        status === HttpStatus.NOT_FOUND
          ? ErrorCode.ROUTE_NOT_FOUND
          : status === HttpStatus.BAD_REQUEST
            ? ErrorCode.BAD_REQUEST
            : status === HttpStatus.UNAUTHORIZED
              ? ErrorCode.AUTHENTICATION_REQUIRED
              : status === HttpStatus.FORBIDDEN
                ? ErrorCode.ACCESS_DENIED
                : ErrorCode.INTERNAL_SERVER_ERROR;

      const payload = formatErrorResponse(
        Array.isArray(message) ? message.join(', ') : message,
        status,
        errorCode,
        typeof exceptionResponse === 'object' ? exceptionResponse : undefined,
        path,
        requestId,
      );

      response.status(status).json(payload);
      return;
    }

    // 4. Handle unexpected / unhandled native Errors
    const unexpectedError = exception instanceof Error ? exception : new Error(String(exception));
    logger.error(
      {
        err: unexpectedError.message,
        stack: unexpectedError.stack,
        path,
        requestId,
      },
      'Unhandled internal exception',
    );

    const payload = formatErrorResponse(
      'An unexpected internal error occurred',
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      ErrorCode.INTERNAL_SERVER_ERROR,
      undefined,
      path,
      requestId,
    );

    response.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(payload);
  }
}
