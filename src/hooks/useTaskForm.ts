import {createFormContext} from '../contexts/FormContext';
import type {TaskContent} from '../tasks';
import {maxBytes, maxCharacters} from '../validation';
import {useForm} from './useForm';

type TaskFields = {title: string; description: string};

export const {FormProvider, useFormContext} = createFormContext<TaskFields>();

export function useTaskForm({title, description}: TaskContent) {
  return useForm<TaskFields>(
    {title, description: description ?? ''},
    {
      required: ['title'],
      validate: ({title, description}) => ({
        title: maxCharacters(title, 255),
        description: maxBytes(description, 65535),
      }),
    }
  );
}
