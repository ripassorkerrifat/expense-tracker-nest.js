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
    let errorMessages: ErrorMessage[] | string | null = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorMessages = exceptionResponse;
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
          message = responseObj.message;
          errorMessages = responseObj.message;
        } else {
          message = exception.message || 'An error occurred';
          errorMessages = exception.message || 'An error occurred';
        }
      } else {
        message = exception.message || 'An error occurred';
        errorMessages = exception.message || 'An error occurred';
      }
    } else if (exception instanceof Error) {
      message = exception.message || 'Internal server error';
      errorMessages = exception.message || 'Internal server error';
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
}
