import {
    MachineIncidentDetail,
    MachineIncidentFilterParams,
    MachineIncidentListResponse,
    MachineIncidentUpdateRequest,
} from '@/types/MachineIncident';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';

export class MachineIncidentService {
    /**
     * Get paginated list of machine incidents with optional search, filter, and date ranges.
     */
    static async getIncidents(
        params?: MachineIncidentFilterParams
    ): Promise<MachineIncidentListResponse> {
        const response = await NetworkService.requestJson<MachineIncidentListResponse>({
            method: 'GET',
            url: ENDPOINTS.MACHINE_INCIDENTS.BASE,
            data: params,
        });

        return response.result as MachineIncidentListResponse;
    }

    /**
     * Get detail of a machine incident by ID.
     */
    static async getIncidentDetail(id: string): Promise<MachineIncidentDetail> {
        const response = await NetworkService.requestJson<MachineIncidentDetail>({
            method: 'GET',
            url: ENDPOINTS.MACHINE_INCIDENTS.DETAIL(id),
        });

        return response.result as MachineIncidentDetail;
    }

    /**
     * Update machine incident root cause and resolution.
     */
    static async updateIncident(
        id: string,
        body: MachineIncidentUpdateRequest
    ): Promise<MachineIncidentDetail> {
        const response = await NetworkService.requestJson<MachineIncidentDetail>({
            method: 'PUT',
            url: ENDPOINTS.MACHINE_INCIDENTS.DETAIL(id),
            data: body,
        });

        return response.result as MachineIncidentDetail;
    }
}
