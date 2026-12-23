import { isBreakWithinShift } from './shiftBreakWindow';

const fullDay = { startTime: '07:30', endTime: '07:30', crossesMidnight: true };
const overnight = { startTime: '22:00', endTime: '06:00', crossesMidnight: true };
const daytime = { startTime: '07:30', endTime: '16:20', crossesMidnight: false };

describe('isBreakWithinShift', () => {
    it.each([
        ['12:00', '13:00'],
        ['23:30', '00:30'],
        ['03:00', '03:30'],
        ['07:00', '07:30'],
    ])('ca 24 giờ nhận giờ nghỉ %s - %s', (start, end) => {
        expect(isBreakWithinShift(fullDay, start, end)).toBe(true);
    });

    it('ca 24 giờ từ chối giờ nghỉ vắt qua giờ đổi ca', () => {
        expect(isBreakWithinShift(fullDay, '07:00', '08:00')).toBe(false);
    });

    it('ca qua đêm giữ nguyên quy tắc cũ', () => {
        expect(isBreakWithinShift(overnight, '23:30', '00:30')).toBe(true);
        expect(isBreakWithinShift(overnight, '05:30', '06:30')).toBe(false);
        expect(isBreakWithinShift(overnight, '12:00', '13:00')).toBe(false);
    });

    it('ca trong ngày giữ nguyên quy tắc cũ', () => {
        expect(isBreakWithinShift(daytime, '12:00', '13:00')).toBe(true);
        expect(isBreakWithinShift(daytime, '16:00', '16:30')).toBe(false);
    });
});
