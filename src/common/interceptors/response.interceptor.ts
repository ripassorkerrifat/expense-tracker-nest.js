import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';
import { SuccessResponse } from '../interfaces/api-response.interface';

interface RequestWithRequestId extends Request {
  requestId?: string;
}

interface DataWithMessage {
  message?: string;
  data?: unknown;
}

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, SuccessResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<SuccessResponse<T>> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithRequestId>();

    return next.handle().pipe(
      map((data: unknown) => {
        // If data is already formatted as SuccessResponse, return it as is
        if (
          data &&
          typeof data === 'object' &&
          'success' in data &&
          (data as { success: boolean }).success === true
        ) {
          return data as SuccessResponse<T>;
        }

        // Extract message and actual data if wrapped
        let message = 'Operation successful';
        let responseData: T | null = null;

        if (data && typeof data === 'object') {
          const dataObj = data as DataWithMessage;
          if ('message' in dataObj && typeof dataObj.message === 'string') {
            message = dataObj.message;
          }
          if ('data' in dataObj) {
            responseData = dataObj.data as T;
          } else {
            responseData = data as T;
          }
        } else {
          responseData = (data as T) || null;
        }

        // Format success response
        const successResponse: SuccessResponse<T> = {
          statusCode: response.statusCode || 200,
          success: true,
          message,
          timestamp: new Date().toISOString(),
          requestId:
            request.requestId ||
            (request.headers['x-request-id'] as string) ||
            'unknown',
          data: responseData as T,
        };

        return successResponse;
      }),
    );
  }
}
