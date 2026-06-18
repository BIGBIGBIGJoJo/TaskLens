"use client";

import { LogOut, Search } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ProjectListItem, View } from "@/components/dashboard/types";
import { formatEnum } from "@/lib/utils";

export function TopBar({
  activeView,
  teams,
  projects,
  selectedTeamId,
  selectedProjectId,
  onTeamChange,
  onProjectChange,
}: {
  activeView: View;
  teams: { id: string; name: string }[];
  projects: readonly Pick<ProjectListItem, "id" | "name" | "key">[];
  selectedTeamId: string;
  selectedProjectId: string;
  onTeamChange: (teamId: string) => void;
  onProjectChange: (projectId: string) => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-[#fbfaf7]/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-stone-500">
            {formatEnum(activeView)}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-stone-950">Northstar operations</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <Input className="w-64 pl-9" placeholder="Search tasks, labels, activity" />
          </div>
          <Select value={selectedTeamId} onChange={(event) => onTeamChange(event.target.value)}>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
          <Select
            value={selectedProjectId}
            onChange={(event) => onProjectChange(event.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.key} · {project.name}
              </option>
            ))}
          </Select>
          <Button variant="secondary" size="icon" aria-label="Sign out" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
