// Nube desde cero: the forms behind each service's "Create" menu.

export type Value = string | string[] | boolean
export type Values = Record<string, Value>

export interface Option {
  value: string
  label?: string
  description?: string
}

/** Runs one AWS operation through the API Explorer and answers its response body. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Call = (service: string, operation: string, params?: Record<string, unknown>) => Promise<any>

export interface Field {
  name: string
  label: string
  type?: 'text' | 'number' | 'password' | 'select' | 'multiselect' | 'textarea' | 'checkbox' | 'tags'
  description?: string
  placeholder?: string
  default?: Value
  optional?: boolean
  options?: Option[]
  /** Options read from the endpoint when the form opens. */
  source?: (call: Call) => Promise<Option[]>
  rows?: number
  monospace?: boolean
  /** Shown only when this answers true for the form's current values. */
  showIf?: (values: Values) => boolean
}

export interface ResultItem {
  label: string
  value: string
  secret?: boolean
}

export interface CreateAction {
  id: string
  label: string
  /** Actions that change what exists go under "Other actions" in the menu. */
  other?: boolean
  description?: string
  submit?: string
  fields: Field[]
  run: (values: Values, call: Call) => Promise<unknown>
  /** What to show once it worked; a short message, or values worth copying. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: (output: any, values: Values) => string | { message: string; items: ResultItem[] }
}

/** One kind of resource the "Delete" menu can delete. */
export interface DeleteAction {
  id: string
  /** The kind of resource, like "Subnet". */
  label: string
  warning?: string
  source: (call: Call) => Promise<Option[]>
  run: (value: string, call: Call) => Promise<unknown>
}

/** Helpers for the catalogs. */
export const text = (values: Values, name: string): string => {
  const value = values[name]
  return typeof value === 'string' ? value.trim() : ''
}
export const list = (values: Values, name: string): string[] => {
  const value = values[name]
  return Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? [value.trim()] : []
}
export const num = (values: Values, name: string): number | undefined => {
  const value = text(values, name)
  return value === '' ? undefined : Number(value)
}
/** "Key=Value" lines as AWS tags. */
export const tagsOf = (values: Values, name: string): { Key: string; Value: string }[] =>
  text(values, name)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf('=')
      return at < 0 ? { Key: line, Value: '' } : { Key: line.slice(0, at).trim(), Value: line.slice(at + 1).trim() }
    })
/** Leaves out the keys whose value is undefined, an empty string or an empty list. */
export function clean<T extends Record<string, unknown>>(params: T): T {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== '' && !(Array.isArray(value) && value.length === 0),
    ),
  ) as T
}
export function parseJson(value: string, what: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    throw new Error(`${what} isn't valid JSON.`)
  }
}
export const nameTag = (values: Values, name = 'name') => {
  const value = text(values, name)
  return value ? [{ Key: 'Name', Value: value }] : []
}
