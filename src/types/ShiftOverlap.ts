export interface ShiftTimeOverlap {
    conflictingFilterId: number;
    conflictingStartTime: string;
    conflictingEndTime: string;
}

export interface ShiftNextDayOverlap {
    date: string;
    nextDate: string;
    filterId: number;
    startTime: string;
    endTime: string;
    shiftEndsAt: string;
    nextDayStartsAt: string;
}

export interface ShiftOverlapError {
    message: string;
    conflictingShift: ShiftTimeOverlap | null;
    conflicts: ShiftNextDayOverlap[];
}
