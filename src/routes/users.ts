import { Router, Request, Response } from "express";
import { User, CreateUserRequest } from "../types/user";
import { getUserById, addUser, userExists } from "../mockData";
import { cache } from "../cache/cacheInstance";
import { JobQueue } from "../queue/jobQueue";

const router = Router();
const jobQueue = new JobQueue();
const inFlightFetches: Map<number, Promise<User | null>> = new Map();

// DB call function
async function fetchUserFromDb(id: number): Promise<User | null> {
  return getUserById(id);
}

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid user ID" });
      return;
    }

    // Check cache first
    const cacheKey = `user:${id}`;
    const cachedUser = cache.get(cacheKey);

    if (cachedUser) {
      res.json(cachedUser);
      return;
    }

    // Check if there's an in-flight request for this ID
    let fetchPromise = inFlightFetches.get(id);

    if (!fetchPromise) {
      // Create new fetch promise
      fetchPromise = jobQueue.enqueue(() => fetchUserFromDb(id));
      inFlightFetches.set(id, fetchPromise);

      // Clean up after promise resolves
      fetchPromise
        .then((user) => {
          inFlightFetches.delete(id);
          // Only cache if key doesn't already exist (to avoid race conditions)
          if (user && !cache.has(cacheKey)) {
            cache.set(cacheKey, user);
          }
        })
        .catch(() => {
          inFlightFetches.delete(id);
        });
    }

    // Wait for the promise (shared across concurrent requests)
    const user = await fetchPromise;

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const { id, name, email }: CreateUserRequest = req.body;

    // Validation
    if (!id || !name || !email) {
      res
        .status(400)
        .json({ error: "Missing required fields: id, name, email" });
      return;
    }

    if (
      typeof id !== "number" ||
      typeof name !== "string" ||
      typeof email !== "string"
    ) {
      res.status(400).json({ error: "Invalid field types" });
      return;
    }

    // Check for duplicates
    if (userExists(id)) {
      res.status(409).json({ error: "User with this ID already exists" });
      return;
    }

    const newUser: User = { id, name, email };

    // Store in mock data
    addUser(newUser);

    // Immediately cache it
    const cacheKey = `user:${id}`;
    cache.set(cacheKey, newUser);

    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
