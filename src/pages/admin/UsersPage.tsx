import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, ShieldCheck, UserCog, UserMinus, Users as UsersIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { usersApi } from '../../api/users';
import { PageHeader } from '../../components/layout/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { PageSpinner } from '../../components/ui/Spinner';
import { StatCard } from '../../components/ui/StatCard';
import { useAuthStore } from '../../store/auth';
import { formatDateTime, getRoleLabel } from '../../utils';
import type { User, UserRole, UserStatus } from '../../types';

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'hr', label: 'HR' },
  { value: 'recruiter', label: 'Recruiter' },
];

const STATUS_OPTIONS: Array<{ value: UserStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'suspended', label: 'Suspended' },
];

const createUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['admin', 'hr', 'recruiter']),
});

const editUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.union([z.literal(''), z.string().min(8, 'Password must be at least 8 characters')]),
  role: z.enum(['admin', 'hr', 'recruiter']),
  status: z.enum(['active', 'inactive', 'suspended']),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type EditUserFormValues = z.infer<typeof editUserSchema>;

function getRoleVariant(role: UserRole): 'default' | 'info' | 'purple' {
  if (role === 'admin') return 'purple';
  if (role === 'hr') return 'info';
  return 'default';
}

function getStatusVariant(status: UserStatus): 'default' | 'success' | 'warning' | 'error' {
  if (status === 'active') return 'success';
  if (status === 'suspended') return 'error';
  return 'warning';
}

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  onSubmit: (values: CreateUserFormValues) => void;
}

function CreateUserModal({ open, onClose, loading, onSubmit }: CreateUserModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      role: 'hr',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        role: 'hr',
      });
    }
  }, [open, reset]);

  return (
    <Modal open={open} onClose={onClose} title="Invite Team Member" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
        </div>

        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="Temporary Password"
          type="password"
          hint="The backend will hash this password before storing it."
          error={errors.password?.message}
          {...register('password')}
        />

        <div>
          <label htmlFor="create-role" className="block text-sm font-medium text-gray-700 mb-1">
            Role
          </label>
          <select
            id="create-role"
            className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            {...register('role')}
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} leftIcon={<Plus className="w-4 h-4" />}>
            Create User
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface EditUserModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  loading: boolean;
  onSubmit: (values: EditUserFormValues) => void;
}

function EditUserModal({ open, user, onClose, loading, onSubmit }: EditUserModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      role: 'hr',
      status: 'active',
    },
  });

  useEffect(() => {
    if (open && user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: '',
        role: user.role,
        status: user.status,
      });
    }
  }, [open, reset, user]);

  return (
    <Modal open={open} onClose={onClose} title="Edit Team Member" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
        </div>

        <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <Input
          label="Reset Password"
          type="password"
          hint="Leave blank to keep the current password."
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-role" className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              id="edit-role"
              className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
              {...register('role')}
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="edit-status" className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              id="edit-status"
              className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
              {...register('status')}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} leftIcon={<Pencil className="w-4 h-4" />}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function UsersPage() {
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();

  const usersQuery = useQuery({
    queryKey: ['users', page],
    queryFn: () => usersApi.getAll({ page, limit: 10 }),
  });

  const createMutation = useMutation({
    mutationFn: usersApi.create,
    onSuccess: (user) => {
      toast.success(`${user.firstName} ${user.lastName} created.`);
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setCreateOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof usersApi.update>[1] }) =>
      usersApi.update(id, payload),
    onSuccess: (user) => {
      toast.success(`${user.firstName} ${user.lastName} updated.`);
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditingUser(null);
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: usersApi.deactivate,
    onSuccess: () => {
      toast.success('User deactivated.');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const handleCreate = (values: CreateUserFormValues) => {
    createMutation.mutate({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      password: values.password,
      role: values.role,
    });
  };

  const handleUpdate = (values: EditUserFormValues) => {
    if (!editingUser) return;

    updateMutation.mutate({
      id: editingUser.id,
      payload: {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        role: values.role,
        status: values.status,
        ...(values.password ? { password: values.password } : {}),
      },
    });
  };

  const handleDeactivate = (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error('You cannot deactivate your own account.');
      return;
    }

    if (!window.confirm(`Deactivate ${user.firstName} ${user.lastName}?`)) {
      return;
    }

    deactivateMutation.mutate(user.id);
  };

  if (usersQuery.isLoading) {
    return <PageSpinner />;
  }

  const data = usersQuery.data;
  const activeOnPage = data?.items.filter((user) => user.status === 'active').length ?? 0;
  const adminsOnPage = data?.items.filter((user) => user.role === 'admin').length ?? 0;

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={data ? `${data.total} total users with role-based access to SmartHire.` : 'Loading users...'}
        action={
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
            Add User
          </Button>
        }
      />

      <div className="px-8 py-6 space-y-6">
        {data && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard
              label="Team Members"
              value={data.total}
              icon={<UsersIcon className="w-5 h-5" />}
              color="indigo"
              sub="Across all pages"
            />
            <StatCard
              label="Active on Page"
              value={activeOnPage}
              icon={<ShieldCheck className="w-5 h-5" />}
              color="green"
              sub="Ready to sign in"
            />
            <StatCard
              label="Admins on Page"
              value={adminsOnPage}
              icon={<UserCog className="w-5 h-5" />}
              color="purple"
              sub="Highest access level"
            />
          </div>
        )}

        <Card padding="none">
          {!data?.items.length ? (
            <EmptyState
              icon={<UsersIcon className="w-8 h-8" />}
              title="No users yet"
              description="Create your first admin, HR, or recruiter account to start collaborating in the platform."
              action={
                <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
                  Create User
                </Button>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px]">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      {['Name', 'Role', 'Status', 'Last Login', 'Created', 'Actions'].map((heading) => (
                        <th
                          key={heading}
                          className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.items.map((user) => {
                      const isCurrentUser = user.id === currentUser?.id;
                      const isInactive = user.status === 'inactive';

                      return (
                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                {user.firstName} {user.lastName}
                                {isCurrentUser && <span className="ml-2 text-xs text-brand-600">(You)</span>}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">{user.email}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={getRoleVariant(user.role)}>{getRoleLabel(user.role)}</Badge>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={getStatusVariant(user.status)} dot>
                              {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">{formatDateTime(user.createdAt)}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                leftIcon={<Pencil className="w-3.5 h-3.5" />}
                                onClick={() => setEditingUser(user)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                leftIcon={<UserMinus className="w-3.5 h-3.5" />}
                                disabled={isCurrentUser || isInactive || deactivateMutation.isPending}
                                onClick={() => handleDeactivate(user)}
                              >
                                Deactivate
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-gray-100 px-6">
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  limit={data.limit}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </Card>
      </div>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        loading={createMutation.isPending}
        onSubmit={handleCreate}
      />

      <EditUserModal
        open={Boolean(editingUser)}
        user={editingUser}
        onClose={() => setEditingUser(null)}
        loading={updateMutation.isPending}
        onSubmit={handleUpdate}
      />
    </div>
  );
}
