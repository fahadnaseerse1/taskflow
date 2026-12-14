import { Role } from '../users/user.entity';

export const PERMISSIONS = [
  { key: 'tasks:create', module: 'Tasks', label: 'Create tasks' },
  { key: 'tasks:view-all', module: 'Tasks', label: 'See every task in the company' },
  { key: 'tasks:update-any', module: 'Tasks', label: 'Change any task' },
  { key: 'tasks:assign-any', module: 'Tasks', label: 'Assign or reassign any task' },
  { key: 'tasks:delete-any', module: 'Tasks', label: 'Delete any task' },
  { key: 'users:view', module: 'Users', label: 'See the full user list' },
  { key: 'users:create', module: 'Users', label: 'Create user accounts' },
  { key: 'users:edit', module: 'Users', label: 'Edit names and emails' },
  { key: 'users:reset-password', module: 'Users', label: 'Set a new password for a user' },
  { key: 'users:deactivate', module: 'Users', label: 'Deactivate and reactivate users' },
  { key: 'users:change-role', module: 'Users', label: 'Change a user\'s role' },
  { key: 'roles:view', module: 'Roles & Access', label: 'See roles and their rights' },
  { key: 'roles:create', module: 'Roles & Access', label: 'Create roles' },
  { key: 'roles:edit', module: 'Roles & Access', label: 'Rename roles and change their rights' },
  { key: 'roles:delete', module: 'Roles & Access', label: 'Delete roles that have no users' },
  { key: 'activity:view', module: 'Activity Log', label: 'Read the activity log' },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]['key'];

export const ALL_PERMISSION_KEYS: string[] = PERMISSIONS.map((p) => p.key);

export const SUPER_ADMIN_ROLE_NAME = 'Super Admin';

export interface DefaultRole {
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
  legacy?: Role;
}

export const DEFAULT_ROLES: DefaultRole[] = [
  {
    name: SUPER_ADMIN_ROLE_NAME,
    description: 'Full control of the system. Always holds every right.',
    isSystem: true,
    permissions: ALL_PERMISSION_KEYS,
    legacy: Role.SUPER_ADMIN,
  },
  {
    name: 'Admin',
    description: 'Runs the day-to-day: all tasks, and creating and editing users.',
    isSystem: true,
    permissions: [
      'tasks:create',
      'tasks:view-all',
      'tasks:update-any',
      'tasks:assign-any',
      'tasks:delete-any',
      'users:view',
      'users:create',
      'users:edit',
      'users:reset-password',
      'roles:view',
      'activity:view',
    ],
    legacy: Role.ADMIN,
  },
  {
    name: 'Team Leader',
    description: 'Manages the team\'s tasks and reads the activity log.',
    isSystem: false,
    permissions: [
      'tasks:create',
      'tasks:view-all',
      'tasks:update-any',
      'tasks:assign-any',
      'tasks:delete-any',
      'users:view',
      'activity:view',
    ],
  },
  {
    name: 'Developer',
    description: 'Works on assigned tasks and can create tasks.',
    isSystem: false,
    permissions: ['tasks:create'],
  },
  {
    name: 'Junior Developer',
    description: 'Works on assigned tasks only.',
    isSystem: false,
    permissions: [],
  },
  {
    name: 'UI/UX Designer',
    description: 'Works on assigned tasks and can create tasks.',
    isSystem: false,
    permissions: ['tasks:create'],
  },
  {
    name: 'QA',
    description: 'Tests across the team, so can see every task and log bugs.',
    isSystem: false,
    permissions: ['tasks:create', 'tasks:view-all'],
  },
  {
    name: 'User',
    description: 'Default role for new registrations.',
    isSystem: true,
    permissions: ['tasks:create'],
    legacy: Role.USER,
  },
];