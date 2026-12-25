import { requireNumber } from "./helpers";
import { type RouteParams } from "vue-router";

export const useProjects = async (params?: RouteParams | undefined) => {
  const { hasRoles, refreshUser, loading, projects } = await useUser();
  // const project = computed(() =>
  //   params ? getProjectFromParams(params) : undefined,
  // );
  const project = ref<FullProject | undefined>();

  const getProjectById = (
    projectId: number | string | undefined | null | string[],
  ): FullProject | undefined => {
    projectId = requireNumber(projectId, "projectId");

    const result = projects.value.find((p) => p.id === projectId);
    return result;
  };

  const createProject = async (
    name: string,
    description: string,
    fields: NewProjectField[],
  ): Promise<FullProject> => {
    return $fetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name, description, fields }),
      headers: {
        "Content-Type": "application/json",
      },
    }).then(async (response) => {
      await refreshUser();
      return response;
    });
  };

  const deleteProject = async (projectId: number): Promise<void> => {
    await $fetch(`/api/projects/${projectId}`, {
      method: "DELETE",
    }).then(async (response) => {
      await refreshUser();
    });
  };

  const patchProject = async (
    projectId: number,
    patch: {
      name?: string;
      description?: string;
      ownerCanDelockObservations?: boolean;
      authorCanDelockObservations?: boolean;
    },
  ): Promise<Response> => {
    return fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
      headers: {
        "Content-Type": "application/json",
      },
    }).then(async (res) => {
      await refreshUser();
      return res;
    });
  };

  const createInviteLink = async (
    projectId: number,
    expiresInDays: 1 | 7 | 30,
  ): Promise<any> => {
    return fetch(`/api/projects/${projectId}/invite-link`, {
      method: "POST",
      body: JSON.stringify({ expiresInDays }),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const getInviteLink = async (projectId: number): Promise<any> => {
    return fetch(`/api/projects/${projectId}/invite-link`, {
      method: "GET",
    });
  };

  const revokeInviteLink = async (projectId: number): Promise<any> => {
    return fetch(`/api/projects/${projectId}/invite-link`, {
      method: "DELETE",
    });
  };

  const acceptInvitation = async (token: string): Promise<any> => {
    return fetch(`/api/invitations/${encodeURIComponent(token)}/accept`, {
      method: "POST",
    });
  };

  const confirmAccessRequest = async (
    projectId: number,
    requestId: number,
  ): Promise<any> => {
    return fetch(
      `/api/projects/${projectId}/access-requests/${requestId}`,
      {
        method: "POST",
      },
    );
  };

  const rejectAccessRequest = async (
    projectId: number,
    requestId: number,
  ): Promise<any> => {
    return fetch(
      `/api/projects/${projectId}/access-requests/${requestId}`,
      {
        method: "DELETE",
      },
    );
  };

  const removeCollaborator = async (
    projectId: number,
    collaboratorId: number,
  ): Promise<any> => {
    return fetch(`/api/projects/${projectId}/collaborators/${collaboratorId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const patchCollaborator = async (
    projectId: number,
    collaboratorId: number,
    patch: { nameInProject: string; role?: string },
  ): Promise<Response> => {
    return fetch(`/api/projects/${projectId}/collaborators/${collaboratorId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const duplicateProject = async (
    name: string,
    projectId: number,
  ): Promise<any> => {
    return fetch(`/api/projects/${projectId}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ name }),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const hasOwnership = (
    projectId: number | string,
    projects: FullProject[],
  ): boolean => {
    projectId = requireNumber(projectId, "projectId");
    if (!projects.length) {
      return false;
    }
    const ownedIds = projects.map((p) => p.id);
    const ownsProject = !!ownedIds.find((id) => id === projectId);
    return ownsProject;
  };

  const getProjectFromParams = (
    params: RouteParams,
  ): FullProject | undefined => {
    try {
      const p = getProjectById(params?.projectId);
      return p;
    } catch {
      return undefined;
    }
  };

  const deleteParameter = async (projectId: number, field: { id: number }) => {
    return fetch(`/api/projects/${projectId}/fields/${field.id}`, {
      method: "DELETE",
    });
  };

  const createParameter = async (projectId: number, field: NewProjectField) => {
    return fetch(`/api/projects/${projectId}/fields`, {
      method: "POST",
      body: JSON.stringify(field),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const updateParameter = async (
    projectId: number,
    fieldId: number,
    field: Partial<NewProjectField>,
  ) => {
    return fetch(`/api/projects/${projectId}/fields/${fieldId}`, {
      method: "PATCH",
      body: JSON.stringify(field),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const moveParameter = async (
    projectId: number,
    fieldId: number,
    moveUp: boolean,
  ) => {
    return fetch(`/api/projects/${projectId}/fields/${fieldId}/move`, {
      method: "PATCH",
      body: JSON.stringify({ up: moveUp }),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const updateParameterIndexes = async (
    projectId: number,
    fieldIndexes: { id: number; index: number }[],
  ) => {
    return fetch(`/api/projects/${projectId}/fields/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ fieldIndexes }),
      headers: {
        "Content-Type": "application/json",
      },
    });
  };

  const isOwner = computed(
    () => project.value?.id && hasRoles(project.value.id, ["OWNER"]),
  );

  watch(
    [() => params?.projectId, projects],
    ([newId]) => {
      if (newId && params) {
        const asNumber = parseInt(newId as string);
        if (!project.value || asNumber !== project.value.id) {
          project.value = getProjectFromParams(params);
        } else {
          // Always update the project reference when projects change
          project.value = getProjectFromParams(params);
        }
      } else {
        project.value = undefined;
      }
    },
    { immediate: true },
  );

  return {
    acceptInvitation,
    confirmAccessRequest,
    createInviteLink,
    createParameter,
    createProject,
    deleteParameter,
    deleteProject,
    duplicateProject,
    getInviteLink,
    getProjectById,
    hasOwnership,
    isOwner,
    loading,
    patchCollaborator,
    patchProject,
    project,
    projects,
    rejectAccessRequest,
    removeCollaborator,
    revokeInviteLink,
    updateParameter,
    moveParameter,
    updateParameterIndexes,
  };
};
