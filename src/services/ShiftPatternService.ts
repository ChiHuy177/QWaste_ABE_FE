import { ShiftPatternForPicking } from '@/types/ShiftPattern';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';

export class ShiftPatternService {
    /**
     * Get shift patterns for picking (dropdowns)
     */
    static async getShiftPatternsForPicking(): Promise<ShiftPatternForPicking[]> {
        const response = await NetworkService.requestJson<ShiftPatternForPicking[]>({
            method: 'GET',
            url: ENDPOINTS.SHIFT_PATTERNS.PICKING,
        });
        return response.result as ShiftPatternForPicking[];
    }
}
