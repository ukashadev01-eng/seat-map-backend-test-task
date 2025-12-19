import { LRUCache } from './LRUCache';
import { User } from '../types/user';

// Shared cache instance
export const cache = new LRUCache<User>(100, 60000);

