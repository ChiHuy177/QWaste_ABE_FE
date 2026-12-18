import { ShiftNextDayOverlap, ShiftOverlapError, ShiftTimeOverlap } from '@/types/ShiftOverlap';
import { getApiErrorMessage } from './apiError';

type ShiftOverlapResult = Partial<ShiftTimeOverlap> & { conflicts?: ShiftNextDayOverlap[] };

const isTimeOverlap = (result: ShiftOverlapResult): result is ShiftTimeOverlap =>
    Boolean(result.conflictingStartTime && result.conflictingEndTime);

export const getShiftOverlapError = (error: unknown): ShiftOverlapError | null => {
    const result = (error as { response?: { data?: { result?: ShiftOverlapResult } } })?.response
        ?.data?.result;
    if (!result) return null;

    const conflictingShift = isTimeOverlap(result) ? result : null;
    const conflicts = Array.isArray(result.conflicts)
        ? result.conflicts.filter((item) => item?.shiftEndsAt && item?.nextDayStartsAt)
        : [];
    if (!conflictingShift && conflicts.length === 0) return null;

    return { message: getApiErrorMessage(error), conflictingShift, conflicts };
};
