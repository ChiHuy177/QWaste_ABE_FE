const mockRequestJson = jest.fn();

jest.mock('../NetworkService', () => ({
    NetworkService: { requestJson: (...args: unknown[]) => mockRequestJson(...args) },
}));

import { ProductionPlanService } from '../ProductionPlanService';

describe('ProductionPlanService.continueProductionPlan', () => {
    beforeEach(() => mockRequestJson.mockReset());

    it('gọi POST incident/continue không kèm body và trả kế hoạch gốc + kế hoạch con', async () => {
        const result = {
            originalProductionPlan: { productionPlanId: 'p1', hasActiveChild: true },
            carryOverProductionPlan: { productionPlanId: 'p2', hasActiveChild: false },
        };
        mockRequestJson.mockResolvedValue({ result });

        await expect(ProductionPlanService.continueProductionPlan('p1')).resolves.toEqual(result);
        expect(mockRequestJson).toHaveBeenCalledWith({
            method: 'POST',
            url: '/api/productionPlans/v1/p1/incident/continue',
        });
    });

    it('lỗi từ backend (vd 1224) được trả về caller để hiện message', async () => {
        const error = new Error('PRODUCTION_PLAN_HAS_ACTIVE_CHILD');
        mockRequestJson.mockRejectedValue(error);

        await expect(ProductionPlanService.continueProductionPlan('p1')).rejects.toBe(error);
    });
});

describe('ProductionPlanService.deferProductionPlan', () => {
    beforeEach(() => mockRequestJson.mockReset());

    it('gọi POST incident/defer với body cũ và trả kế hoạch gốc + kế hoạch con', async () => {
        const request = {
            plannedDate: '2026-12-22',
            machineId: 'm1',
            moldId: 'mold-1',
            sequence: 999_999,
            incidentReason: 'TOOL_ADJUSTMENT' as const,
        };
        const result = {
            originalProductionPlan: { productionPlanId: 'p1', hasActiveChild: true },
            carryOverProductionPlan: { productionPlanId: 'p2', hasActiveChild: false },
        };
        mockRequestJson.mockResolvedValue({ result });

        await expect(ProductionPlanService.deferProductionPlan('p1', request)).resolves.toEqual(
            result
        );
        expect(mockRequestJson).toHaveBeenCalledWith({
            method: 'POST',
            url: '/api/productionPlans/v1/p1/incident/defer',
            data: request,
        });
    });

    it('lỗi 1223 / 1224 / 1225 được trả về caller để hiện message', async () => {
        const error = new Error('PRODUCTION_PLAN_NOT_PARTIAL');
        mockRequestJson.mockRejectedValue(error);

        await expect(
            ProductionPlanService.deferProductionPlan('p1', {
                plannedDate: '2026-12-22',
                machineId: 'm1',
                moldId: 'mold-1',
                sequence: 1,
                incidentReason: 'TOOL_ADJUSTMENT',
            })
        ).rejects.toBe(error);
    });
});

describe('ProductionPlanService.terminateProductionPlan', () => {
    beforeEach(() => mockRequestJson.mockReset());

    it('gọi PUT incident/terminate với lý do và trả kế hoạch đã kết thúc', async () => {
        const result = { productionPlanId: 'p1', status: 'PARTIAL', sequenceNo: null };
        mockRequestJson.mockResolvedValue({ result });

        await expect(
            ProductionPlanService.terminateProductionPlan('p1', {
                incidentReason: 'OTHER',
                reason: 'Hủy đơn',
            })
        ).resolves.toEqual(result);
        expect(mockRequestJson).toHaveBeenCalledWith({
            method: 'PUT',
            url: '/api/productionPlans/v1/p1/incident/terminate',
            data: { incidentReason: 'OTHER', reason: 'Hủy đơn' },
        });
    });

    it('lỗi 1218 (không còn PENDING) được trả về caller để hiện message', async () => {
        const error = new Error('PRODUCTION_PLAN_NOT_PENDING');
        mockRequestJson.mockRejectedValue(error);

        await expect(
            ProductionPlanService.terminateProductionPlan('p1', { incidentReason: 'OTHER' })
        ).rejects.toBe(error);
    });
});
