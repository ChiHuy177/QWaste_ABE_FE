import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { IndustryFilter } from '@/types/IndustryFilter';

dayjs.extend(customParseFormat);

export const isBreakWithinShift = (
    shift: Pick<IndustryFilter, 'startTime' | 'endTime' | 'crossesMidnight'>,
    breakStartTime: string,
    breakEndTime: string
): boolean => {
    const shiftStart = dayjs(shift.startTime, 'HH:mm');
    let shiftEnd = dayjs(shift.endTime, 'HH:mm');
    let breakStart = dayjs(breakStartTime, 'HH:mm');
    let breakEnd = dayjs(breakEndTime, 'HH:mm');

    if (shift.crossesMidnight) {
        if (!shiftEnd.isAfter(shiftStart)) {
            shiftEnd = shiftEnd.add(1, 'day');
        }

        if (breakStart.isBefore(shiftStart)) {
            breakStart = breakStart.add(1, 'day');
        }

        if (breakEnd.isBefore(shiftStart)) {
            breakEnd = breakEnd.add(1, 'day');
        }
    }

    if (breakEnd.isBefore(breakStart)) {
        breakEnd = breakEnd.add(1, 'day');
    }

    return !breakStart.isBefore(shiftStart) && !breakEnd.isAfter(shiftEnd);
};
