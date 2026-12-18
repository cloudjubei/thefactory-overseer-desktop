import type { ChatRecordingPageChange } from 'thefactory-tools/types'

/** What a project says about its app. */
export type ProjectAppMetadata = { hasApp?: boolean; appDir?: string } | undefined

/** What a chat has open beside it. */
export type PointingPage = { kind: 'app' | 'website'; projectId: string }

/** The pages each recording made beside this chat visited, by its kept video. */
export type RecordedPages = ReadonlyMap<string, readonly ChatRecordingPageChange[]>
