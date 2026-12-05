export type InsetSyncEdge = 'left' | 'right' | 'top'

/** Edges of the below-status-bar screens: the top safe area and both laterals. */
export const INSET_SYNC_TOP_LEFT_RIGHT_EDGES: InsetSyncEdge[] = ['top', 'left', 'right']
/** Lateral-only edges, for screens whose own layout resolves the top. */
export const INSET_SYNC_LATERAL_EDGES: InsetSyncEdge[] = ['left', 'right']
