import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ErrorResponse,
  ErrorMessage,
} from '../interfaces/api-response.interface';

interface RequestWithRequestId extends Request {
  requestId?: string;
}

interface ValidationErrorResponse {
  message?: string | string[];
  error?: string;
  statusCode?: number;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithRequestId>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorMessages: ErrorMessage[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        if (exceptionResponse.includes('E11000 duplicate key error')) {
          status = HttpStatus.CONFLICT;
          const res = this.buildDuplicateKeyErrorMessages({
            message: exceptionResponse,
          });
          message = res.message;
          errorMessages = res.errorMessages;
        } else if (
          status === HttpStatus.NOT_FOUND &&
          exceptionResponse.includes('Cannot')
        ) {
          const res = this.formatRouteNotFoundError(
            exceptionResponse,
            request.method,
            request.url,
          );
          message = res.message;
          errorMessages = res.errorMessages;
        } else {
          message = exceptionResponse;
          errorMessages = [
            {
              field: 'general',
              message: exceptionResponse,
            },
          ];
        }
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as ValidationErrorResponse;

        // Handle validation errors (class-validator format)
        if (Array.isArray(responseObj.message)) {
          message = 'Validation failed';
          errorMessages = this.formatValidationErrors(responseObj.message);
        } else if (
          responseObj.message &&
          typeof responseObj.message === 'string'
        ) {
          if (responseObj.message.includes('E11000 duplicate key error')) {
            status = HttpStatus.CONFLICT;
            const res = this.buildDuplicateKeyErrorMessages({
              message: responseObj.message,
            });
            message = res.message;
            errorMessages = res.errorMessages;
          } else if (
            status === HttpStatus.NOT_FOUND &&
            responseObj.message &&
            typeof responseObj.message === 'string' &&
            responseObj.message.includes('Cannot')
          ) {
            const res = this.formatRouteNotFoundError(
              responseObj.message,
              request.method,
              request.url,
            );
            message = res.message;
            errorMessages = res.errorMessages;
          } else {
            message = responseObj.message;
            errorMessages = [
              {
                field: 'general',
                message: responseObj.message,
              },
            ];
          }
        } else {
          message = exception.message || 'An error occurred';
          errorMessages = [
            {
              field: 'general',
              message,
            },
          ];
        }
      } else {
        message = exception.message || 'An error occurred';
        errorMessages = [
          {
            field: 'general',
            message,
          },
        ];
      }
    } else if (this.isMongoDuplicateKeyError(exception)) {
      status = HttpStatus.CONFLICT;
      const { message: duplicateMessage, errorMessages: duplicateErrors } =
        this.buildDuplicateKeyErrorMessages(exception);
      message = duplicateMessage;
      errorMessages = duplicateErrors;
    } else if (exception instanceof Error) {
      message = exception.message || 'Internal server error';
      errorMessages = [
        {
          field: 'general',
          message,
        },
      ];
      this.logger.error(
        `Unhandled exception: ${exception.message}`,
        exception.stack,
      );
    }

    const errorResponse: ErrorResponse = {
      success: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      requestId:
        request.requestId ||
        (request.headers['x-request-id'] as string) ||
        'unknown',

      errorMessages,
    };

    // Log error for debugging
    this.logger.error(
      `${request.method} ${request.url} - Status: ${status} - Message: ${message}`,
    );

    response.status(status).json(errorResponse);
  }

  /**
   * Formats validation errors into an array of ErrorMessage objects
   * Each error has a field and message property
   * Takes the first error message for each field
   */
  private formatValidationErrors(messages: string[]): ErrorMessage[] {
    const errorMessagesMap = new Map<string, string>();
    const errorMessages: ErrorMessage[] = [];

    messages.forEach((message) => {
      // Extract field name from validation message
      // Format: "first_name should not be empty" or "email must be an email"
      const fieldMatch = message.match(/^(\w+)\s/);
      if (fieldMatch) {
        const field = fieldMatch[1];
        // Only add if not already added (take first error per field)
        if (!errorMessagesMap.has(field)) {
          errorMessagesMap.set(field, message);
          errorMessages.push({
            field,
            message,
          });
        }
      } else {
        // If no field match, add to general errors
        if (!errorMessagesMap.has('general')) {
          errorMessagesMap.set('general', message);
          errorMessages.push({
            field: 'general',
            message,
          });
        }
      }
    });

    return errorMessages;
  }

  /**
   * Detects Mongo duplicate key errors (code 11000)
   */
  private isMongoDuplicateKeyError(exception: unknown): exception is {
    code: number;
    keyPattern?: Record<string, unknown>;
    keyValue?: Record<string, unknown>;
    message?: string;
  } {
    if (!exception || typeof exception !== 'object' || !('code' in exception)) {
      return false;
    }

    const anyException = exception as { code?: unknown; message?: unknown };
    const code = anyException.code;

    if (code === 11000) return true;

    if (
      typeof anyException.message === 'string' &&
      anyException.message.includes('E11000 duplicate key error')
    )
      return true;

    return false;
  }

  /**
   * Builds a standardised response for duplicate key errors
   */
  private buildDuplicateKeyErrorMessages(exception: {
    keyPattern?: Record<string, unknown>;
    keyValue?: Record<string, unknown>;
    message?: string;
  }): { message: string; errorMessages: ErrorMessage[] } {
    const errorMessages: ErrorMessage[] = [];

    const keyPattern = exception.keyPattern ?? {};
    const keyValue = exception.keyValue ?? {};

    const patternFields = Object.keys(keyPattern);
    if (patternFields.length > 0) {
      patternFields.forEach((field) => {
        const value = keyValue[field];
        const valueString =
          value !== undefined ? JSON.stringify(value) : undefined;

        errorMessages.push({
          field,
          message:
            valueString !== undefined
              ? `${valueString} already exists for ${field}`
              : `${field} must be unique`,
        });
      });
    } else if (typeof exception.message === 'string') {
      // Fallback: parse the field and value from the raw Mongo message if possible
      // Example: E11000 ... index: email_1 dup key: { email: "admin@example.com" }
      const fieldMatch = exception.message.match(/index:\s+(\w+)_\d+/);
      const dupKeyMatch = exception.message.match(
        /dup key:\s*\{\s*(\w+):\s*([^}]+)\s*\}/,
      );

      const fieldFromIndex = fieldMatch?.[1];
      const fieldFromDup = dupKeyMatch?.[1];
      const rawValue = dupKeyMatch?.[2]?.trim();

      const field = fieldFromDup ?? fieldFromIndex ?? 'general';
      const valueString = rawValue ?? 'this value';

      errorMessages.push({
        field,
        message: `${valueString} already exists for ${field}`,
      });
    } else {
      errorMessages.push({
        field: 'general',
        message: 'Duplicate value violates unique constraint',
      });
    }

    const message =
      errorMessages.length === 1
        ? errorMessages[0].message
        : 'Duplicate value violates unique constraint';

    return { message, errorMessages };
  }

  /**
   * Formats route not found errors (404) with helpful messages
   */
  private formatRouteNotFoundError(
    errorMessage: string,
    method: string,
    url: string,
  ): { message: string; errorMessages: ErrorMessage[] } {
    const routeMatch = errorMessage.match(/Cannot\s+\w+\s+(.+)/);
    const attemptedRoute = routeMatch?.[1] ?? url;

    const message = `The endpoint ${method} ${attemptedRoute} does not exist.`;

    return {
      message,
      errorMessages: [
        {
          field: 'route',
          message,
        },
      ],
    };
  }
}
