import { describe, expect, it } from "vitest";
import { Role } from "@/generated/prisma/enums";
import { canRolePerform } from "@/lib/rbac";

describe("RBAC role hierarchy", () => {
  it("allows owners and admins to perform admin actions", () => {
    expect(canRolePerform(Role.OWNER, Role.ADMIN)).toBe(true);
    expect(canRolePerform(Role.ADMIN, Role.ADMIN)).toBe(true);
  });

  it("prevents viewers from mutating member-scoped resources", () => {
    expect(canRolePerform(Role.VIEWER, Role.MEMBER)).toBe(false);
    expect(canRolePerform(Role.MEMBER, Role.VIEWER)).toBe(true);
  });
});
