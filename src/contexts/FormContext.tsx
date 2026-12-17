import {createContext, PropsWithChildren, useContext} from 'react';
import type {Form} from '../hooks/useForm';

export function createFormContext<T extends object>() {
  const FormContext = createContext<Form<T> | null>(null);

  function FormProvider({form, children}: PropsWithChildren<{form: Form<T>}>) {
    return <FormContext.Provider value={form}>{children}</FormContext.Provider>;
  }

  function useFormContext() {
    const form = useContext(FormContext);
    if (!form) throw new Error('useFormContext must be used inside FormProvider');
    return form;
  }

  return {FormProvider, useFormContext};
}
