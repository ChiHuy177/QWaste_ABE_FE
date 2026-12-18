import { MachineWithStatusLogsSummary } from '@/types/Machine';
import { SpaceOverview } from '@/types/Space';
import { computeSpaceStats, computeStatsFromMachines } from './spaceStatsUtils';

const createMachine = (
    overrides: Partial<MachineWithStatusLogsSummary>
): MachineWithStatusLogsSummary =>
    ({
        machineId: 'machine-1',
        machineName: 'PR09',
        machineCode: 'PR09',
        power: 1,
        currentStatus: 'RUNTIME',
        ...overrides,
    }) as MachineWithStatusLogsSummary;

const createSpace = (overrides: Partial<SpaceOverview>): SpaceOverview =>
    ({
        spaceId: 1,
        spaceCode: 'F1',
        spaceName: 'Factory 1',
        children: [],
        machineChildren: [],
        ...overrides,
    }) as SpaceOverview;

const splitMachine = createMachine({
    runtimeByStatus: { RUNTIME: 36000, IDLE: 7200, ERROR: 1800, OFFLINE: 3600 },
    plannedRuntimeByStatus: { RUNTIME: 36000, IDLE: 4800, ERROR: 1800 },
    unplannedRuntimeByStatus: { IDLE: 2400 },
});

describe('spaceStatsUtils - thời gian trong ca / ngoài ca', () => {
    it('cộng đúng giây trong ca và ngoài ca của nhiều máy', () => {
        const stats = computeStatsFromMachines([
            splitMachine,
            createMachine({
                machineId: 'machine-2',
                runtimeByStatus: { RUNTIME: 300, IDLE: 0, ERROR: 60, OFFLINE: 0 },
                plannedRuntimeByStatus: { RUNTIME: 100 },
                unplannedRuntimeByStatus: { RUNTIME: 200, ERROR: 60 },
            }),
        ]);

        expect(stats.hasShiftSplit).toBe(true);
        expect(stats.inShiftSeconds).toEqual({ runtime: 36100, idle: 4800, error: 1800 });
        expect(stats.outsideShiftSeconds).toEqual({ runtime: 200, idle: 2400, error: 60 });
        expect(stats.runtimeSeconds).toBe(36300);
        expect(stats.idleSeconds).toBe(7200);
        expect(stats.errorSeconds).toBe(1860);
    });

    it('cộng cả máy ở khu vực con', () => {
        const space = createSpace({
            machineChildren: [splitMachine],
            children: [createSpace({ spaceId: 2, machineChildren: [splitMachine] })],
        });

        expect(computeSpaceStats(space).inShiftSeconds.runtime).toBe(72000);
        expect(computeSpaceStats(space).outsideShiftSeconds.idle).toBe(4800);
    });

    it('phần ngoài ca bằng 0 khi backend trả map rỗng lúc lọc ca', () => {
        const stats = computeStatsFromMachines([
            createMachine({
                plannedRuntimeByStatus: { RUNTIME: 500 },
                unplannedRuntimeByStatus: {},
            }),
        ]);

        expect(stats.hasShiftSplit).toBe(true);
        expect(stats.outsideShiftSeconds).toEqual({ runtime: 0, idle: 0, error: 0 });
    });

    it('không bật phần tách khi backend chưa trả 2 map', () => {
        const stats = computeStatsFromMachines([
            createMachine({ runtimeByStatus: { RUNTIME: 10, IDLE: 0, ERROR: 0, OFFLINE: 0 } }),
        ]);

        expect(stats.hasShiftSplit).toBe(false);
    });
});
