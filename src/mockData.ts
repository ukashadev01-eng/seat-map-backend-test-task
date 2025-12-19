import { User } from './types/user';

export const mockUsers: Record<number, User> = {
  1: { id: 1, name: "John Doe", email: "john@example.com" },
  2: { id: 2, name: "Jane Smith", email: "jane@example.com" },
  3: { id: 3, name: "Alice Johnson", email: "alice@example.com" }
};

export function getUserById(id: number): User | null {
  return mockUsers[id] || null;
}

export function addUser(user: User): void {
  mockUsers[user.id] = user;
}

export function userExists(id: number): boolean {
  return id in mockUsers;
}

