export interface ErrorDetail {
  field: string;
  message: string;
}

export class AppError extends Error {
  statusCode: number;
  errors?: ErrorDetail[];

  constructor(statusCode: number, message: string, errors?: ErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
