import {
    DowntimeMachineRollupResponse,
    DowntimeMachineIncidentResponse,
    DowntimeMachineStatusLogResponse,
    DowntimeMachinesParams,
    DowntimeMachineIncidentsParams,
    DowntimeMachineStatusLogsParams,
} from '@/types/Downtime';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';

const omitEmpty = (params: object): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== null)
    );

export class DowntimeService {
    static async getMachines({
        period,
        keyword,
        ...rest
    }: DowntimeMachinesParams): Promise<DowntimeMachineRollupResponse> {
        const response = await NetworkService.requestJson<DowntimeMachineRollupResponse>({
            method: 'GET',
            url:
                'startDate' in period
                    ? ENDPOINTS.DOWNTIME.MACHINES_BY_DATE_RANGE
                    : ENDPOINTS.DOWNTIME.MACHINES_BY_FILTER,
            data: omitEmpty({ ...period, ...rest, keyword: keyword?.trim() || undefined }),
        });
        return response.result as DowntimeMachineRollupResponse;
    }

    static async getMachineIncidents({
        machineId,
        period,
        ...paging
    }: DowntimeMachineIncidentsParams): Promise<DowntimeMachineIncidentResponse> {
        const response = await NetworkService.requestJson<DowntimeMachineIncidentResponse>({
            method: 'GET',
            url:
                'startDate' in period
                    ? ENDPOINTS.DOWNTIME.MACHINE_INCIDENTS_BY_DATE_RANGE(machineId)
                    : ENDPOINTS.DOWNTIME.MACHINE_INCIDENTS_BY_FILTER(machineId),
            data: omitEmpty({ ...period, ...paging }),
        });
        return response.result as DowntimeMachineIncidentResponse;
    }

    static async getMachineStatusLogs({
        machineId,
        period,
        ...paging
    }: DowntimeMachineStatusLogsParams): Promise<DowntimeMachineStatusLogResponse> {
        const response = await NetworkService.requestJson<DowntimeMachineStatusLogResponse>({
            method: 'GET',
            url:
                'startDate' in period
                    ? ENDPOINTS.DOWNTIME.MACHINE_STATUS_LOGS_BY_DATE_RANGE(machineId)
                    : ENDPOINTS.DOWNTIME.MACHINE_STATUS_LOGS_BY_FILTER(machineId),
            data: omitEmpty({ ...period, ...paging }),
        });
        return response.result as DowntimeMachineStatusLogResponse;
    }
}
