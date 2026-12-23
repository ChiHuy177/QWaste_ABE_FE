import { PaginatedResult } from './Common';

export type MachineIncidentStatus = 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

export type MachineIncidentErrorType = 'MACHINE' | 'MOLD';

export type MachineIncidentEndReason = 'MACHINE_RUN' | 'SHIFT_END';

export interface MachineIncidentCopiedFrom {
    errorType: string | null;
    rootCause: string | null;
    resolution: string | null;
}

export interface MachineIncidentAuditMetaData {
    createdAt: string;
    updatedAt: string;
    createdBy: string;
    updatedBy: string;
}

export interface MachineIncidentItem {
    machineIncidentId: string;
    incidentCode: string;
    machineId: string;
    machineCode: string | null;
    machineName: string | null;
    location: string;
    errorMessage: string | null;
    status: MachineIncidentStatus;
    source: string;
    stopGroupId: string;
    groupStartTime: string;
    businessDate: string;
    shiftFilterId: number;
    startTime: string;
    endTime: string | null;
    endReason: MachineIncidentEndReason | null;
    durationMinutes: number | null;
    detectedLate: boolean;
    longStopAt: string | null;
    errorType: MachineIncidentErrorType | null;
    moldId: string | null;
    moldCode: string | null;
    rootCause: string | null;
    resolution: string | null;
    copiedFrom: MachineIncidentCopiedFrom | null;
    auditMetaData: MachineIncidentAuditMetaData;
}

export type MachineIncidentGroupItem = Pick<
    MachineIncidentItem,
    'machineIncidentId' | 'incidentCode' | 'startTime' | 'endTime' | 'status'
>;

export interface MachineIncidentDetail extends MachineIncidentItem {
    groupIncidents: MachineIncidentGroupItem[];
}

export interface MachineIncidentListResponse {
    page: PaginatedResult<MachineIncidentItem>;
    totalIncidents: number;
    activeIncidents: number;
}

export interface MachineIncidentFilterParams {
    search?: string;
    incidentCode?: string;
    resolution?: string;
    status?: MachineIncidentStatus;
    machineId?: string;
    filterId?: number;
    shiftFilterId?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    size?: number;
    sort?: string;
}

export interface MachineIncidentUpdateRequest {
    errorType: MachineIncidentErrorType | null;
    moldId: string | null;
    rootCause: string | null;
    resolution: string | null;
}
