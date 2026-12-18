import type {
  AppPointingProject,
  AttachmentFile,
  RemoteBrowserRecordingStopped,
} from 'thefactory-ui/headless'
import type { ChatContext } from 'thefactory-ui/headless/api'
import { NON_POINTING_CHAT_TYPES } from './chatPointingConstants'
import type { ProjectAppMetadata, RecordedPages } from './chatPointingTypes'

/** Whether a person can point at a page from this chat: every chat they write in, no run's. */
export function canPointFromChat(context: ChatContext): boolean {
  return !NON_POINTING_CHAT_TYPES.includes(context.type)
}

/** Whether a project has an app to point at: said so, or an app folder it has not turned off. */
export function projectHasApp(metadata: ProjectAppMetadata): boolean {
  return metadata?.hasApp === true || (metadata?.hasApp !== false && !!metadata?.appDir)
}

/**
 * The projects whose app or pages a chat can point at: a project's chat its own, a group chat
 * its group's, an Overseer chat every project. A group or Overseer chat lets the person choose.
 */
export function pointingProjects(
  context: ChatContext,
  projects: readonly AppPointingProject[],
  groupProjectIds: readonly string[],
): AppPointingProject[] {
  const byId = new Map(projects.map((project) => [project.id, project]))
  if (context.projectId)
    return [
      byId.get(context.projectId) ?? {
        id: context.projectId,
        title: context.projectId,
        hasApp: false,
      },
    ]
  if (context.groupId)
    return groupProjectIds.flatMap((id) => {
      const project = byId.get(id)
      return project ? [project] : []
    })
  return [...projects]
}

/**
 * The project a website left from a file opens under in the in-app browser: the chat's own, or none
 * (`''`) in a group or Overseer chat, whose own pages it opens among; never a silent first project.
 */
export function openHereProject(context: ChatContext): string {
  return context.projectId ?? ''
}

/** The recorded pages with a stopped recording's, under its kept video; one that visited none adds nothing. */
export function recordedPagesWith(
  recorded: RecordedPages,
  stopped: RemoteBrowserRecordingStopped,
): RecordedPages {
  if (!stopped.pages.length) return recorded
  return new Map([...recorded, [stopped.ref.clip ?? stopped.file, stopped.pages]])
}

/** A file with the pages its recording visited, when a recording here made it and it says none yet. */
export function withPagesVisited(
  attachment: AttachmentFile,
  recorded: RecordedPages,
): AttachmentFile {
  const pages = recorded.get(attachment.file)
  return pages && !attachment.pagesVisited
    ? { ...attachment, pagesVisited: [...pages] }
    : attachment
}
