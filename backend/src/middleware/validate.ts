import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const err: any = new Error('Validation failed');
      err.status = 400;
      err.errors = result.error.format();
      return next(err);
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const err: any = new Error('Query validation failed');
      err.status = 400;
      err.errors = result.error.format();
      return next(err);
    }
    (req as any).validatedQuery = result.data;
    next();
  };
}
