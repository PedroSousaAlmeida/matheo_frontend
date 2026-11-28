import { AxiosError } from 'axios'

export const httpStatus = (error: unknown) =>
  error instanceof AxiosError ? error.response?.status : undefined

export const isNotFound = (error: unknown) => httpStatus(error) === 404

/** 401: a sessão acabou e o RequireAuth leva ao login; não é tela de erro. */
export const isUnauthorized = (error: unknown) => httpStatus(error) === 401
