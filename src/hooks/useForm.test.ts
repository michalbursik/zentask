import {act, renderHook} from '@testing-library/react';
import {useForm} from './useForm';

test('saving without navigation establishes the new baseline for dirty and discard', async () => {
  const {result} = renderHook(() => useForm({title: 'Original'}));
  const onSuccess = jest.fn();
  act(() => result.current.change('title', 'Saved'));
  await act(() => result.current.submit(async (values) => ({...values, id: 5}), {onSuccess}));
  expect(onSuccess).toHaveBeenCalledWith({title: 'Saved', id: 5});
  expect(result.current.pending).toBe(false);
  expect(result.current.isDirty).toBe(false);
  act(() => result.current.change('title', 'Unfinished'));
  act(() => result.current.discard());
  expect(result.current.values.title).toBe('Saved');
});

test('submit blocks an invalid draft even when called directly', async () => {
  const {result} = renderHook(() => useForm({title: 'Original'}, {required: ['title']}));
  const send = jest.fn();
  act(() => result.current.change('title', ' '));
  await act(() => result.current.submit(send));
  expect(send).not.toHaveBeenCalled();
});
