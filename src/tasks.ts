export type TaskContent = {title: string; description: string | null};
export type Task = TaskContent & {id: number; key: string; done: boolean};

export type TaskActions = {
  pending: Partial<Record<number, 'status' | 'delete'>>;
  onToggle: (task: Task) => void;
  onDelete: (task: Task) => void;
};
