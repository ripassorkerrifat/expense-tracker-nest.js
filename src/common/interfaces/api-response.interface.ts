// Success Response Interface
export interface SuccessResponse<T = any> {
  success: true;
  statusCode: number;
  message: string;
  timestamp: string;
  requestId: string;
  data: T;
}

// Error Message Interface
export interface ErrorMessage {
  field: string;
  message: string;
}

// Error Response Interface
export interface ErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  timestamp: string;
  requestId: string;
  errorMessages: ErrorMessage[] | string | null;
}

// Union type for API Response
export type ApiResponse<T = any> = SuccessResponse<T> | ErrorResponse;
