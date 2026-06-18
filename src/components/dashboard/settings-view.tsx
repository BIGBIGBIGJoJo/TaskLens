"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/dashboard/display";
import type { BootstrapMembership, BootstrapTeam } from "@/components/dashboard/types";
import { formatEnum } from "@/lib/utils";

export function SettingsView({
  team,
  members,
}: {
  team?: Pick<BootstrapTeam, "name" | "slug" | "description">;
  members: readonly BootstrapMembership[];
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardTitle>Workspace</CardTitle>
        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="text-stone-500">Name</dt>
            <dd className="mt-1 font-medium">{team?.name}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Slug</dt>
            <dd className="mt-1 font-medium">{team?.slug}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Description</dt>
            <dd className="mt-1 leading-6">{team?.description}</dd>
          </div>
        </dl>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <Badge>{members.length}</Badge>
        </CardHeader>
        <div className="divide-y divide-stone-200">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between py-3">
              <Avatar user={member.user} />
              <Badge
                variant={
                  member.role === "OWNER" ? "ink" : member.role === "ADMIN" ? "green" : "neutral"
                }
              >
                {formatEnum(member.role)}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
