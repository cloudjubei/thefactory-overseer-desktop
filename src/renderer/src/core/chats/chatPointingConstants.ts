import type { ChatContext } from 'thefactory-ui/headless/api'

/** Chats a run or a request writes: nobody points at a page from them. */
export const NON_POINTING_CHAT_TYPES: readonly ChatContext['type'][] = [
  'AGENT_RUN_STORY',
  'AGENT_RUN_FEATURE',
  'AGENT_RUN_TASK',
  'GROUP_AGENT_RUN_TASK',
  'FEATURE_REQUEST',
]
