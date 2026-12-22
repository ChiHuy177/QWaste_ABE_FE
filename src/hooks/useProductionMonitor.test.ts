import { act, renderHook } from '@testing-library/react';
import type { ProductionPlanWsPayload } from '@/types/ProductionPlan';
import { useProductionMonitor } from './useProductionMonitor';

const mockSubscribe = jest.fn();

jest.mock('@/contexts/WebSocketContext', () => ({
    useWebSocketContext: () => ({
        wsService: { subscribe: (...args: unknown[]) => mockSubscribe(...args) },
        isConnected: true,
    }),
}));

const DATE = '2026-12-21';
const knownPlanIds = new Set(['plan-1']);

const send = (payload: ProductionPlanWsPayload) => {
    const callback = mockSubscribe.mock.calls[0][1] as (message: unknown) => void;
    act(() => {
        callback({ type: 'DATA', payload });
    });
};

const statusPayload = (
    overrides: Partial<Extract<ProductionPlanWsPayload, { type: 'ProductionPlan_Status' }>> = {}
): ProductionPlanWsPayload => ({
    type: 'ProductionPlan_Status',
    productionPlanId: 'plan-1',
    machineId: 'machine-1',
    plannedDate: DATE,
    fromStatus: 'PAUSE',
    toStatus: 'PARTIAL',
    trigger: 'MQTT_RESET',
    incidentReason: null,
    reason: null,
    ...overrides,
});

const productionPayload = (actualQuantity: number): ProductionPlanWsPayload => ({
    type: 'ProductionPlan_Production',
    productionPlanId: 'plan-1',
    machineId: 'machine-1',
    plannedDate: DATE,
    actualQuantity,
    plannedQuantity: 500,
});

const onSequenceChanged = jest.fn();

const renderMonitor = () =>
    renderHook(() =>
        useProductionMonitor({
            machineIds: ['machine-1'],
            dateIso: DATE,
            knownPlanIds,
            onSequenceChanged,
        })
    );

const manualTerminate = { fromStatus: 'PENDING', trigger: 'MANUAL' } as const;

describe('useProductionMonitor', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        mockSubscribe.mockReset();
        onSequenceChanged.mockReset();
        mockSubscribe.mockReturnValue(() => {});
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('bản tin trạng thái và sản lượng của cùng kế hoạch trong một lô đều được giữ', () => {
        const { result } = renderMonitor();

        send(statusPayload());
        send(productionPayload(480));
        act(() => {
            jest.advanceTimersByTime(500);
        });

        const entry = result.current.statusMap.get('plan-1');
        expect(entry?.status).toBe('PARTIAL');
        expect(entry?.trigger).toBe('MQTT_RESET');
        expect(entry?.actualQuantity).toBe(480);
    });

    it('sản lượng đến trễ cho kế hoạch đã kết thúc chỉ đổi actualQuantity', () => {
        const { result } = renderMonitor();

        send(statusPayload());
        act(() => {
            jest.advanceTimersByTime(500);
        });
        send(productionPayload(495));
        act(() => {
            jest.advanceTimersByTime(500);
        });

        const entry = result.current.statusMap.get('plan-1');
        expect(entry?.status).toBe('PARTIAL');
        expect(entry?.actualQuantity).toBe(495);
    });

    it('nhiều bản tin sản lượng dồn dập chỉ giữ giá trị cuối trong một lần cập nhật', () => {
        const { result } = renderMonitor();

        [10, 20, 30, 40].forEach((quantity) => send(productionPayload(quantity)));
        expect(result.current.statusMap.size).toBe(0);

        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(result.current.statusMap.get('plan-1')?.actualQuantity).toBe(40);
    });

    it('bản tin của ngày khác bị bỏ qua', () => {
        const { result } = renderMonitor();

        send(statusPayload({ plannedDate: '2026-12-20' }));
        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(result.current.statusMap.size).toBe(0);
    });

    it('người khác kết thúc kế hoạch PENDING thì tải lại danh sách một lần cho cả lô', () => {
        const { result } = renderMonitor();

        send(statusPayload(manualTerminate));
        send(statusPayload({ ...manualTerminate, productionPlanId: 'plan-2' }));
        expect(onSequenceChanged).not.toHaveBeenCalled();
        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(onSequenceChanged).toHaveBeenCalledTimes(1);
        expect(result.current.statusMap.get('plan-1')?.status).toBe('PARTIAL');
    });

    it('kết thúc kế hoạch PENDING của ngày khác vẫn tải lại vì đổi Seq máy của cả máy', () => {
        const { result } = renderMonitor();

        send(statusPayload({ ...manualTerminate, plannedDate: '2026-12-22' }));
        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(onSequenceChanged).toHaveBeenCalledTimes(1);
        expect(result.current.statusMap.size).toBe(0);
    });

    it('reset counter và các chuyển trạng thái khác không tải lại danh sách', () => {
        renderMonitor();

        send(statusPayload());
        send(statusPayload({ fromStatus: 'PENDING', toStatus: 'RUNNING', trigger: 'MQTT_RUN' }));
        send(statusPayload({ fromStatus: 'PAUSE', trigger: 'MANUAL' }));
        act(() => {
            jest.advanceTimersByTime(500);
        });

        expect(onSequenceChanged).not.toHaveBeenCalled();
    });
});
