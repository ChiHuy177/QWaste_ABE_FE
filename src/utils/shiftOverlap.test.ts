import { normalizeErrorBody } from '@/lib/bff-error';
import { getShiftOverlapError } from './shiftOverlap';

const conflictingShift = {
    conflictingFilterId: 21,
    conflictingStartTime: '14:00',
    conflictingEndTime: '22:00',
};

const conflicts = [
    {
        date: '2026-11-28',
        nextDate: '2026-11-29',
        filterId: 23,
        startTime: '22:00',
        endTime: '08:00',
        shiftEndsAt: '2026-11-29T08:00',
        nextDayStartsAt: '2026-11-29T07:30',
    },
];

const throughBff = (body: unknown) => ({
    response: { status: 400, data: normalizeErrorBody(body, 400) },
});

describe('getShiftOverlapError', () => {
    it('lấy được ca bị chồng của lỗi 918 sau khi đi qua BFF', () => {
        const error = throughBff({ code: 918, message: 'Trùng giờ', result: conflictingShift });

        expect(getShiftOverlapError(error)).toEqual({
            message: 'Trùng giờ',
            conflictingShift,
            conflicts: [],
        });
    });

    it.each([919, 1808])('lấy được các cặp ngày của lỗi %i sau khi đi qua BFF', (code) => {
        const error = throughBff({ code, message: 'Kéo qua ngày sau', result: { conflicts } });

        expect(getShiftOverlapError(error)).toEqual({
            message: 'Kéo qua ngày sau',
            conflictingShift: null,
            conflicts,
        });
    });

    it('nhận biết theo dữ liệu, không phụ thuộc mã lỗi', () => {
        const error = {
            response: {
                status: 400,
                data: { code: 99999, message: 'Lỗi mới', result: { conflicts } },
            },
        };

        expect(getShiftOverlapError(error)?.conflicts).toEqual(conflicts);
    });

    it.each([
        ['không có result', undefined],
        ['result rỗng', {}],
        ['conflicts rỗng', { conflicts: [] }],
        ['conflicts có cấu trúc khác', { conflicts: [{ id: 1 }, null] }],
        ['result là mảng', [{ id: 1 }]],
    ])('trả về null khi %s', (_name, result) => {
        expect(getShiftOverlapError(throughBff({ code: 1808, message: 'Lỗi', result }))).toBeNull();
    });

    it('trả về null khi lỗi không có response', () => {
        expect(getShiftOverlapError(new Error('Network Error'))).toBeNull();
        expect(getShiftOverlapError(undefined)).toBeNull();
    });
});

describe('normalizeErrorBody', () => {
    it.each([918, 919, 1808])('chuyển tiếp result của lỗi chồng ca %i', (code) => {
        const body = normalizeErrorBody({ code, message: 'Lỗi', result: { a: 1 } }, 400);

        expect(body.result).toEqual({ a: 1 });
    });

    it('không chuyển tiếp result của các lỗi khác', () => {
        const result = { message: 'Lỗi', tokens: { accessToken: 'x' } };

        expect(normalizeErrorBody({ code: 1805, result }, 400)).toEqual({
            code: 1805,
            message: 'Lỗi',
            isSuccess: false,
            source: 'upstream',
        });
    });

    it('giữ nguyên dạng lỗi cũ khi không có result', () => {
        expect(normalizeErrorBody({ code: 1805, message: 'Lỗi' }, 400)).toEqual({
            code: 1805,
            message: 'Lỗi',
            isSuccess: false,
            source: 'upstream',
        });
    });
});
