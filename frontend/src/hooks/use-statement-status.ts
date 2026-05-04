'use client';

import {useQuery} from '@tanstack/react-query';
import {statementQuery} from '@/lib/api/queries/statements';

/**
 * Polls a single statement's processing status. Stops polling once the
 * statement reaches a terminal status.
 */
export function useStatementStatus(id: string, enabled: boolean = true) {
  return useQuery({
    ...statementQuery(id),
    enabled: enabled && Boolean(id)
  });
}
