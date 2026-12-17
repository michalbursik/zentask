import {useState} from 'react';
import {useActive} from './useActive';
import {ApiError, errorMessage} from '../api/http';

type Errors<T> = Partial<Record<keyof T, string>>;

type FormOptions<T> = {
  mode?: 'onChange' | 'onSubmit';
  required?: (keyof T)[];
  validate?: (values: T) => Errors<T>;
};

type SubmitOptions<Result> = {
  onSuccess?: (result: Result) => void;
  onError?: (error: unknown) => boolean;
};

export function useForm<T extends object>(initial: T, options: FormOptions<T> = {}) {
  const isActive = useActive();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState<Errors<T>>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');

  const fields = Object.keys(values) as (keyof T & string)[];
  const isDirty = fields.some((field) => !Object.is(saved[field], values[field]));
  const validateOnSubmit = options.mode === 'onSubmit';
  const missing =
    options.required?.filter((field) => !/\S/.test(String(values[field] ?? ''))) ?? [];
  const validation = options.validate?.(values);
  const errors = {...validation, ...fieldErrors};
  const isValid = !missing.length && !Object.values(errors).some(Boolean);
  const canSubmit = !pending && (validateOnSubmit || (isDirty && isValid));

  function change<K extends keyof T>(field: K, value: T[K]) {
    setValues((current) => ({...current, [field]: value}));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = {...current};
      delete next[field];
      return next;
    });
    setFailure('');
  }

  function discard() {
    setValues(saved);
    setFieldErrors({});
    setFailure('');
  }

  async function submit<Result>(
    send: (values: T) => Promise<Result>,
    {onSuccess, onError}: SubmitOptions<Result> = {}
  ) {
    if (!canSubmit) return;
    setFailure('');
    if (validateOnSubmit) {
      const messages: Errors<T> = {...validation};
      for (const field of missing) messages[field] = 'The field is mandatory';
      setFieldErrors(messages);
      if (Object.values(messages).some(Boolean)) return;
    }
    setPending(true);
    let result: Result;
    try {
      result = await send(values);
    } catch (error) {
      if (!isActive() || onError?.(error)) return;
      const messages: Errors<T> = {};
      if (error instanceof ApiError) {
        for (const field of fields) {
          const message = error.errors[field]?.[0];
          if (message) messages[field] = message;
        }
      }
      if (Object.keys(messages).length) setFieldErrors(messages);
      else setFailure(errorMessage(error));
      return;
    } finally {
      setPending(false);
    }
    if (!isActive()) return;
    setSaved(values);
    onSuccess?.(result);
  }

  return {
    values,
    errors: validateOnSubmit ? fieldErrors : errors,
    pending,
    failure,
    setFailure,
    isDirty,
    isValid,
    canSubmit,
    change,
    discard,
    submit,
  };
}

export type Form<T extends object> = ReturnType<typeof useForm<T>>;
