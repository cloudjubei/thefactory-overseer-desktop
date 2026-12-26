/** The address schemes the app hands to the system: web pages and mail. */
export const EXTERNAL_LINK_PROTOCOLS: readonly string[] = ['http:', 'https:', 'mailto:']

/** What the log says when the system would not open an address. */
export const EXTERNAL_LINK_REFUSED = 'The link could not be opened'
