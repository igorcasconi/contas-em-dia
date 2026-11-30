import { afterAll, describe, expect, test } from "vitest";

import { admin, anon, createTestUser, type TestUser } from "./helpers";

describe("keep_alive", () => {
  const users: TestUser[] = [];

  afterAll(async () => {
    await Promise.all(users.map((user) => user.remove()));
  });

  test("anon (publishable key, no session) calls it and gets 1", async () => {
    const { data, error } = await anon.rpc("keep_alive");

    expect(error).toBeNull();
    expect(data).toBe(1);
  });

  test("authenticated user is denied", async () => {
    const user = await createTestUser();
    users.push(user);

    const { error } = await user.client.rpc("keep_alive");

    expect(error?.code).toBe("42501");
  });

  test("service_role is denied", async () => {
    const { error } = await admin.rpc("keep_alive");

    expect(error?.code).toBe("42501");
  });
});
