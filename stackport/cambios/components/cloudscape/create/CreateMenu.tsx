// Nube desde cero: the "Create" and "Delete" menus each service page gets, with a form per action.
// Every form runs its AWS calls through the API Explorer's backend, so it needs no
// route of its own.
import { useEffect, useMemo, useState } from 'react'
import Alert from '@cloudscape-design/components/alert'
import Box from '@cloudscape-design/components/box'
import Button from '@cloudscape-design/components/button'
import ButtonDropdown from '@cloudscape-design/components/button-dropdown'
import Checkbox from '@cloudscape-design/components/checkbox'
import CopyToClipboard from '@cloudscape-design/components/copy-to-clipboard'
import Form from '@cloudscape-design/components/form'
import FormField from '@cloudscape-design/components/form-field'
import Input from '@cloudscape-design/components/input'
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs'
import Modal from '@cloudscape-design/components/modal'
import Multiselect from '@cloudscape-design/components/multiselect'
import Select from '@cloudscape-design/components/select'
import SpaceBetween from '@cloudscape-design/components/space-between'
import Textarea from '@cloudscape-design/components/textarea'
import { toast } from 'sonner'
import { CREATE_ACTIONS, DELETE_ACTIONS } from './catalog/index'
import type { CreateAction, DeleteAction, Field, Option, ResultItem, Value, Values } from './types'
import { useCall } from './useCall'

const NONE = ''

function initialValues(action: CreateAction): Values {
  const values: Values = {}
  for (const field of action.fields) {
    values[field.name] =
      field.default ?? (field.type === 'checkbox' ? false : field.type === 'multiselect' ? [] : '')
  }
  return values
}

function isEmpty(value: Value | undefined): boolean {
  return value === undefined || value === '' || (Array.isArray(value) && value.length === 0)
}

function FieldInput({
  field,
  value,
  options,
  invalid,
  onChange,
}: {
  field: Field
  value: Value
  options: Option[] | undefined
  invalid: boolean
  onChange: (value: Value) => void
}) {
  const type = field.type ?? 'text'
  if (type === 'checkbox') {
    return (
      <Checkbox checked={value === true} onChange={({ detail }) => onChange(detail.checked)}>
        {field.label}
      </Checkbox>
    )
  }
  if (type === 'select') {
    const all = [...(field.optional ? [{ value: NONE, label: '— None —' }] : []), ...(options ?? [])]
    const selected = all.find((option) => option.value === value) ?? null
    return (
      <Select
        selectedOption={selected}
        options={all}
        invalid={invalid}
        statusType={options === undefined ? 'loading' : 'finished'}
        loadingText="Loading"
        empty="Nothing to choose yet"
        filteringType={all.length > 8 ? 'auto' : 'none'}
        placeholder={field.placeholder ?? 'Choose'}
        onChange={({ detail }) => onChange(detail.selectedOption.value ?? NONE)}
      />
    )
  }
  if (type === 'multiselect') {
    const chosen = Array.isArray(value) ? value : []
    return (
      <Multiselect
        selectedOptions={(options ?? []).filter((option) => chosen.includes(option.value))}
        options={options ?? []}
        invalid={invalid}
        statusType={options === undefined ? 'loading' : 'finished'}
        loadingText="Loading"
        empty="Nothing to choose yet"
        placeholder={field.placeholder ?? 'Choose'}
        onChange={({ detail }) => onChange(detail.selectedOptions.map((option) => option.value ?? ''))}
      />
    )
  }
  if (type === 'textarea' || type === 'tags') {
    return (
      <Textarea
        value={typeof value === 'string' ? value : ''}
        rows={field.rows ?? (type === 'tags' ? 3 : 8)}
        invalid={invalid}
        placeholder={field.placeholder ?? (type === 'tags' ? 'Key=Value, one per line' : undefined)}
        spellcheck={false}
        onChange={({ detail }) => onChange(detail.value)}
      />
    )
  }
  return (
    <Input
      value={typeof value === 'string' ? value : ''}
      type={type === 'number' ? 'number' : type === 'password' ? 'password' : 'text'}
      invalid={invalid}
      placeholder={field.placeholder}
      onChange={({ detail }) => onChange(detail.value)}
    />
  )
}

function ResultView({ message, items }: { message: string; items: ResultItem[] }) {
  return (
    <Alert type="success" header={message}>
      <KeyValuePairs
        columns={1}
        items={items.map((item) => ({
          label: item.label,
          // A private key has many lines: they are kept, in a box that scrolls
          value: item.value.includes('\n') ? (
            <SpaceBetween size="xs">
              <Textarea readOnly value={item.value} rows={8} ariaLabel={item.label} />
              <CopyToClipboard
                copyButtonText="Copy"
                textToCopy={item.value}
                copySuccessText={`${item.label} copied`}
                copyErrorText="Couldn't copy"
              />
            </SpaceBetween>
          ) : (
            <CopyToClipboard
              variant="inline"
              textToCopy={item.value}
              copySuccessText={`${item.label} copied`}
              copyErrorText="Couldn't copy"
            />
          ),
        }))}
      />
    </Alert>
  )
}

function CreateModal({ action, onClose, onCreated }: { action: CreateAction; onClose: () => void; onCreated: () => void }) {
  const call = useCall()
  const [values, setValues] = useState<Values>(() => initialValues(action))
  const [options, setOptions] = useState<Record<string, Option[]>>({})
  const [loadErrors, setLoadErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ message: string; items: ResultItem[] } | null>(null)

  useEffect(() => {
    let live = true
    for (const field of action.fields) {
      if (field.options) {
        setOptions((current) => ({ ...current, [field.name]: field.options ?? [] }))
      } else if (field.source) {
        field
          .source(call)
          .then((found) => live && setOptions((current) => ({ ...current, [field.name]: found })))
          .catch((err: unknown) => {
            if (!live) return
            setOptions((current) => ({ ...current, [field.name]: [] }))
            setLoadErrors((current) => ({ ...current, [field.name]: err instanceof Error ? err.message : String(err) }))
          })
      }
    }
    return () => {
      live = false
    }
  }, [action, call])

  const visible = action.fields.filter((field) => !field.showIf || field.showIf(values))
  const missing = visible.filter((field) => !field.optional && field.type !== 'checkbox' && isEmpty(values[field.name]))

  const submit = async () => {
    setSubmitted(true)
    setError(null)
    if (missing.length > 0) return
    setRunning(true)
    try {
      const output = await action.run(values, call)
      onCreated()
      const shown = action.result?.(output, values)
      if (shown && typeof shown === 'object') {
        setDone(shown)
      } else {
        toast.success(shown || `${action.label}: done`)
        onClose()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
    }
  }

  return (
    <Modal
      visible
      size="medium"
      onDismiss={onClose}
      header={action.label}
      footer={
        <Box float="right">
          {done ? (
            <Button variant="primary" onClick={onClose}>
              Close
            </Button>
          ) : (
            <SpaceBetween direction="horizontal" size="xs">
              <Button variant="link" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" loading={running} onClick={() => void submit()}>
                {action.submit ?? action.label}
              </Button>
            </SpaceBetween>
          )}
        </Box>
      }
    >
      {done ? (
        <ResultView message={done.message} items={done.items} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <Form errorText={error ?? undefined}>
            <SpaceBetween size="m">
              {action.description && <Box color="text-body-secondary">{action.description}</Box>}
              {visible.map((field) => {
                const invalid = submitted && missing.includes(field)
                return (
                  <FormField
                    key={field.name}
                    label={field.type === 'checkbox' ? undefined : field.label}
                    description={field.description}
                    constraintText={field.optional && field.type !== 'checkbox' ? 'Optional' : undefined}
                    errorText={invalid ? 'Required' : loadErrors[field.name]}
                    stretch
                  >
                    <FieldInput
                      field={field}
                      value={values[field.name]}
                      options={field.options ?? (field.source ? options[field.name] : undefined)}
                      invalid={invalid}
                      onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
                    />
                  </FormField>
                )
              })}
            </SpaceBetween>
          </Form>
        </form>
      )}
    </Modal>
  )
}

/** The "Create" button of a service page, or nothing when the service has no forms. */
export function CreateMenu({ service, onCreated }: { service: string; onCreated: () => void }) {
  const actions = useMemo(() => CREATE_ACTIONS[service] ?? [], [service])
  const [open, setOpen] = useState<CreateAction | null>(null)
  if (actions.length === 0) return null
  return (
    <>
      <ButtonDropdown
        variant="primary"
        items={[
          ...actions.filter((action) => !action.other).map((action) => ({ id: action.id, text: action.label })),
          ...(actions.some((action) => action.other)
            ? [
                {
                  text: 'Other actions',
                  items: actions
                    .filter((action) => action.other)
                    .map((action) => ({ id: action.id, text: action.label })),
                },
              ]
            : []),
        ]}
        onItemClick={({ detail }) => setOpen(actions.find((action) => action.id === detail.id) ?? null)}
      >
        Create
      </ButtonDropdown>
      {open && <CreateModal key={open.id} action={open} onClose={() => setOpen(null)} onCreated={onCreated} />}
    </>
  )
}

const CONFIRMATION = 'delete'

function DeleteModal({ action, onClose, onDeleted }: { action: DeleteAction; onClose: () => void; onDeleted: () => void }) {
  const call = useCall()
  const [options, setOptions] = useState<Option[] | undefined>(undefined)
  const [selected, setSelected] = useState<Option | null>(null)
  const [typed, setTyped] = useState('')
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    action
      .source(call)
      .then((found) => live && setOptions(found))
      .catch((err: unknown) => {
        if (!live) return
        setOptions([])
        setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      live = false
    }
  }, [action, call])

  const ready = selected !== null && typed.trim().toLowerCase() === CONFIRMATION
  const submit = async () => {
    if (!ready || running) return
    setRunning(true)
    setError(null)
    try {
      await action.run(selected.value, call)
      onDeleted()
      toast.success(`${action.label} ${selected.label ?? selected.value}: deletion requested`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setRunning(false)
    }
  }

  return (
    <Modal
      visible
      size="medium"
      onDismiss={onClose}
      header={`Delete: ${action.label}`}
      footer={
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="link" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" disabled={!ready} loading={running} onClick={() => void submit()}>
              Delete
            </Button>
          </SpaceBetween>
        </Box>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <Form errorText={error ?? undefined}>
          <SpaceBetween size="m">
            <Alert type="warning">{action.warning ? `${action.warning} ` : ''}This can’t be undone.</Alert>
            <FormField label={action.label} stretch>
              <Select
                selectedOption={selected}
                options={options ?? []}
                statusType={options === undefined ? 'loading' : 'finished'}
                loadingText="Loading"
                empty="Nothing to delete"
                filteringType={(options?.length ?? 0) > 8 ? 'auto' : 'none'}
                placeholder="Choose"
                onChange={({ detail }) => setSelected((options ?? []).find((option) => option.value === detail.selectedOption.value) ?? null)}
              />
            </FormField>
            <FormField label={`To confirm, type ${CONFIRMATION}`} stretch>
              <Input value={typed} placeholder={CONFIRMATION} onChange={({ detail }) => setTyped(detail.value)} />
            </FormField>
          </SpaceBetween>
        </Form>
      </form>
    </Modal>
  )
}

/** The "Delete" button of a service page, or nothing when its own page already deletes. */
export function DeleteMenu({ service, onDeleted }: { service: string; onDeleted: () => void }) {
  const actions = useMemo(() => DELETE_ACTIONS[service] ?? [], [service])
  const [open, setOpen] = useState<DeleteAction | null>(null)
  if (actions.length === 0) return null
  return (
    <>
      <ButtonDropdown
        items={actions.map((action) => ({ id: action.id, text: action.label }))}
        onItemClick={({ detail }) => setOpen(actions.find((action) => action.id === detail.id) ?? null)}
      >
        Delete
      </ButtonDropdown>
      {open && <DeleteModal key={open.id} action={open} onClose={() => setOpen(null)} onDeleted={onDeleted} />}
    </>
  )
}
