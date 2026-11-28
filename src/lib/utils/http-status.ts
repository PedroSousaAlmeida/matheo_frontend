import { AxiosError } from 'axios'

export const httpStatus = (error: unknown) =>
  error instanceof AxiosError ? error.response?.status : undefined

export const isNotFound = (error: unknown) => httpStatus(error) === 404
