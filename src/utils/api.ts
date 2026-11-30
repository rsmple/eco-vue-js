import {type Reactive, type Ref, reactive, watch} from 'vue'

import type WForm from '@/components/Form/WForm.vue'
import type WFormValidator from '@/components/Form/WFormValidator.vue'

import {useOptionalRouter} from '@/composables/useOptionalRouter'
import {Notify} from '@/utils/Notify'
import {getCountText, getText} from '@/utils/texts'

import {get, isEqualArrObj} from './utils'

type ErrorResponse<Response> = {
  [Key in 'detail' | 'non_field_errors' | keyof Response]?: Key extends 'detail' ? string : string[]
}

export class ApiError<Data extends RequestData = NonNullable<unknown>, ErrorData = ErrorResponse<Data>> extends Error {
  constructor(public readonly response: RequestResponse<ErrorData, Data>) {
    super()
  }
}

export class ApiErrorCancel<Data extends RequestData = NonNullable<unknown>> extends ApiError<Data, undefined> {
  constructor(response: RequestResponse<undefined, Data>) {
    super(response)
  }
}

export const UNAVAILABLE_STATUS_LIST: readonly number[] = [502, 503, 504]

/** The server could not be reached, or a gateway in front of it answered instead; a network failure has no `status` */
export class ApiErrorUnavailable<Data extends RequestData = NonNullable<unknown>> extends ApiError<Data, ErrorResponse<Data> | undefined> {
  constructor(response: RequestResponse<ErrorResponse<Data> | undefined, Data>) {
    super(response)
  }
}

const isFieldErrors = (value: unknown): value is Record<string, unknown> => value instanceof Object && !Array.isArray(value)

const getItemErrors = (data: unknown): unknown[] | undefined => {
  if (Array.isArray(data)) return data.some(isFieldErrors) ? data : undefined

  if (!isFieldErrors(data)) return undefined

  return Object.values(data).find((value): value is unknown[] => Array.isArray(value) && value.some(isFieldErrors))
}

/** Summary of field errors that come without a general message: how many items of a list were rejected, or a hint to fix the highlighted fields. */
export const describeFieldErrors = (data: unknown): string | undefined => {
  const itemErrors = getItemErrors(data)

  if (itemErrors) return getCountText('invalidItems', itemErrors.filter(item => isFieldErrors(item) && Object.keys(item).length !== 0).length)

  if (isFieldErrors(data) && Object.keys(data).length !== 0) return getText('invalidFields')

  return undefined
}

export const handleApiError = <Error>(
  error: Error,
  form?: {invalidate: ComponentInstance<typeof WForm>['invalidate']} | null,
  field?: string,
  formValidator?: {invalidate: ComponentInstance<typeof WFormValidator>['invalidate']} | null,
): Promise<Error> => {
  if (error instanceof ApiError && !(error instanceof ApiErrorCancel)) {
    const caption = (error.response?.data as ErrorResponse<NonNullable<unknown>>)?.detail
      ?? error.response?.data?.non_field_errors?.join(', ')
      ?? (field ? (get<string[], Record<string, string[]>>(error.response?.data as Record<string, string[]> ?? {}, field))?.join(', ') : undefined)

    Notify.error({
      title: getText('error'),
      caption: caption === undefined ? describeFieldErrors(error.response?.data) : typeof caption === 'string' && caption.length < 200 ? caption : undefined,
    })

    if (formValidator && caption && caption.length < 200) formValidator.invalidate(caption)
    if (error.response?.data instanceof Object) form?.invalidate(error.response.data)
  }

  return Promise.reject(error)
}

export const encodeQueryParam = <T>(value: T): EncodeQueryParam<T> | undefined => {
  if (value === undefined) return undefined

  if (Array.isArray(value)) {
    if (value.length === 0) return undefined

    if (value.every(Number.isInteger) || value.every(item => typeof item === 'string')) return value.join(',') as EncodeQueryParam<T>
    else return JSON.stringify(value) as EncodeQueryParam<T>
  } else {
    if (value instanceof Object) return JSON.stringify(value) as EncodeQueryParam<T>
    else return `${ value }` as EncodeQueryParam<T>
  }
}

export const encodeQueryParams = <T>(params: T): EncodeQueryParams<T> => {
  const result = {} as EncodeQueryParams<T>

  for (const key in params) {
    const value = encodeQueryParam(params[key])

    if (value === undefined || value === '' || value === '[]' || value === '{}') continue

    result[key] = value
  }

  return result
}

export const encodeRouteParams = <T>(params: T): Partial<EncodeQueryParams<T>> => {
  const result = {} as Partial<EncodeQueryParams<T>>

  for (const key in params) {
    const value = encodeQueryParam(params[key])

    if (value === undefined || value === '' || value === '[]' || value === '{}') {
      result[key] = undefined
    } else {
      result[key] = value
    }
  }

  return result
}

export const createUseQueryParams = <QueryParams extends Record<string, unknown>>(config: {[Key in keyof QueryParams]: ParseFn<QueryParams[Key]>}) => {
  const keyList = Object.keys(config).filter(key => config[key]) as Array<keyof QueryParams>

  const parse = (queryParams: Partial<QueryParams> | Reactive<Partial<QueryParams>>, value: EncodeQueryParams<Partial<QueryParams>>) => {
    for (const key of keyList) {
      const resultValue = config[key](value[key])

      if (queryParams[key as keyof typeof queryParams] === resultValue) continue

      if (
        Array.isArray(queryParams[key as keyof typeof queryParams]) &&
        Array.isArray(resultValue) &&
        isEqualArrObj(queryParams[key as keyof typeof queryParams] as unknown[], resultValue)
      ) continue

      if (
        resultValue === undefined ||
        Number.isNaN(resultValue) ||
        (Array.isArray(resultValue) && resultValue.length === 0)
      ) {
        delete queryParams[key as keyof typeof queryParams]
      } else {
        queryParams[key as keyof typeof queryParams] = resultValue as typeof queryParams[keyof typeof queryParams]
      }
    }

    return queryParams
  }

  const queryParams = reactive<Partial<QueryParams>>({})
  let lastQuery: EncodeQueryParams<Partial<QueryParams>> | null = null

  const fn = (route: {query: EncodeQueryParams<Partial<QueryParams>>, hash?: string}, enabled?: Ref<boolean>) => {
    const router = useOptionalRouter()

    const updateQueryParams = (value: Partial<QueryParams>, fields?: (string | number)[]) => {
      const data = fields?.length ? {...queryParams} as Partial<QueryParams> : value
      let current: Partial<QueryParams> = data
      if (fields?.length) {
        for (const field of fields) {
          if (fields.indexOf(field) !== fields.length - 1) current = current[field] as Partial<QueryParams>
          else {
            current[field as keyof QueryParams] = value as QueryParams[keyof QueryParams]
            break
          }
        }
      }

      router.replace({
        query: {...route.query as Record<string, string>, ...encodeRouteParams(data)},
        hash: Object.keys(data).length === 1 && 'ordering' in data ? route.hash : undefined,
      })
    }

    const handle = watch(() => route.query, value => {
      if (lastQuery === value) return
      parse(queryParams, value)

      lastQuery = value
    }, {immediate: enabled ? enabled.value : true})

    if (enabled) {
      watch(enabled, value => {
        if (value) handle.resume()
        else handle.pause()
      }, {immediate: true})
    }
  
    return {
      queryParams,
      updateQueryParams,
    }
  }

  const useQueryParamsLocal = (initialParams: Partial<QueryParams> = {}) => {
    const queryParams = reactive<Partial<QueryParams>>({...initialParams})

    const updateQueryParams = (value: Partial<QueryParams>, fields?: (string | number)[]) => {
      const data = fields?.length ? {} as Partial<QueryParams> : value
      let current: Partial<QueryParams> = data
      if (fields?.length) {
        for (const field of fields) {
          if (fields.indexOf(field) !== fields.length - 1) current = current[field] as Partial<QueryParams>
          else {
            current[field as keyof QueryParams] = value as QueryParams[keyof QueryParams]
            break
          }
        }
      }
    
      for (const key of Object.keys(data) as Array<keyof QueryParams>) {
        if (data[key] === undefined || (Array.isArray(data[key]) && data[key].length === 0)) {
          delete queryParams[key as keyof typeof queryParams]
        } else {
          queryParams[key as keyof typeof queryParams] = data[key] as never
        }
      }
    }

    return {
      queryParams,
      updateQueryParams,
    }
  }

  fn.config = config
  fn.parse = parse
  fn.filterFields = <QP extends Partial<QueryParams> & Record<string, unknown>>(queryParams: QP): QueryParams => {
    const result: QueryParams = {} as QueryParams
    for (const key of keyList) {
      const value = queryParams[key]
      if (value !== undefined) result[key] = value as QueryParams[keyof QueryParams]
    }
    return result
  }

  fn.useQueryParamsLocal = useQueryParamsLocal

  return fn as typeof fn & {QueryParams: Partial<QueryParams>}
}

export const isRequestResponse = <Data>(value: unknown): value is RequestResponse<Data> => {
  return value instanceof Object && Object.keys(value).length <= (4 satisfies ObjectKeys<RequestResponse<Data>>['length']) && 'data' in value
}
