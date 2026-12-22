import type { MachineIncidentItem } from '@/types/MachineIncident';
import { getTintedIncidentIds } from './Columns';

const incident = (machineIncidentId: string, stopGroupId: string) =>
    ({ machineIncidentId, stopGroupId }) as MachineIncidentItem;

describe('getTintedIncidentIds', () => {
    it('các dòng cùng lần dừng có cùng màu nền, lần dừng kế tiếp đổi màu', () => {
        const tinted = getTintedIncidentIds([
            incident('a', 'g1'),
            incident('b', 'g2'),
            incident('c', 'g2'),
            incident('d', 'g3'),
        ]);

        expect([...tinted]).toEqual(['b', 'c']);
    });
});
