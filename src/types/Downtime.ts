import type { MachineStatusLogPeriod, MachineStatusLogSort } from './Machine';

export interface PageResponse<T> {
    content: T[];
    pageNumber: number;
    pageSize: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}

export interface DowntimeMachineInfo {
    machineId: string;
    machineCode: string | null;
    machineName: string;
    location: string;
    totalDowntimeSeconds: number;
    totalIncidents: number;
}

export type DowntimeMachineRollupItem = DowntimeMachineInfo;

export interface DowntimeMachineRollupResponse {
    page: PageResponse<DowntimeMachineRollupItem>;
    totalAffectedMachines: number;
    totalDowntimeSeconds: number;
}

export interface DowntimeMachineIncidentItem {
    incidentCode: string;
    startTime: string;
    endTime: string | null;
    rootCause: string | null;
    durationMinutes: number;
    formattedDuration: string;
}

export interface DowntimeMachineIncidentResponse {
    machineInfo: DowntimeMachineInfo;
    page: PageResponse<DowntimeMachineIncidentItem>;
}

export interface DowntimeStatusLogItem {
    status: 'ERROR';
    startTime: string;
    endTime: string | null;
    durationSeconds: number;
    continuedFrom: string | null;
    continuedTo: string | null;
    ongoing: boolean;
}

export interface DowntimeMachineStatusLogResponse {
    machineInfo: DowntimeMachineInfo;
    page: PageResponse<DowntimeStatusLogItem>;
}

/** Cùng bộ lọc với thẻ: kỳ có sẵn gửi ca bằng shiftFilterId, khoảng ngày gửi ca bằng filterId. */
export type DowntimePeriod = MachineStatusLogPeriod;

export interface DowntimeMachinesParams {
    period: DowntimePeriod;
    spaceId?: number;
    keyword?: string;
    page?: number;
    size?: number;
}

export interface DowntimeMachineIncidentsParams {
    machineId: string;
    period: DowntimePeriod;
    page: number;
    size: number;
}

export interface DowntimeMachineStatusLogsParams extends DowntimeMachineIncidentsParams {
    sort: MachineStatusLogSort;
}
