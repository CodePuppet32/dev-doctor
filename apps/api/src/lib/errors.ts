export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

export function toErrorResponse(input: {
  code: string;
  message: string;
  requestId: string;
}): ApiErrorShape {
  return {
    error: {
      code: input.code,
      message: input.message,
      requestId: input.requestId,
    },
  };
}
