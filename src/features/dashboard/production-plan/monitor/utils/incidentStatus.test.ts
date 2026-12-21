import { isPartialFollowUpAvailable } from './incidentStatus';

const row = (overrides: Partial<Parameters<typeof isPartialFollowUpAvailable>[0]> = {}) => ({
    status: 'PARTIAL' as const,
    hasActiveChild: false,
    plannedQuantity: 500,
    actualQuantity: 480,
    ...overrides,
});

describe('isPartialFollowUpAvailable', () => {
    it('kế hoạch PARTIAL còn thiếu và chưa có kế hoạch con thì được dời / chạy tiếp', () => {
        expect(isPartialFollowUpAvailable(row())).toBe(true);
        expect(isPartialFollowUpAvailable(row({ actualQuantity: null }))).toBe(true);
    });

    it('đã có kế hoạch con thì khóa dời / chạy tiếp', () => {
        expect(isPartialFollowUpAvailable(row({ hasActiveChild: true }))).toBe(false);
    });

    it('đã đủ số lượng thì không còn gì để dời / chạy tiếp', () => {
        expect(isPartialFollowUpAvailable(row({ actualQuantity: 500 }))).toBe(false);
    });

    it('trạng thái khác PARTIAL không có dời / chạy tiếp', () => {
        expect(isPartialFollowUpAvailable(row({ status: 'PAUSE' }))).toBe(false);
    });
});
