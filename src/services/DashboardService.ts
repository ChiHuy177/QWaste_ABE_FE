import {
    DashboardEfficiencyResponse,
    DashboardDowntimeResponse,
    DashboardRuntimeResponse,
    DashboardProductionResponse,
    DashboardFilterQueryParams,
    DashboardDateRangeQueryParams,
    DashboardMachineEfficiencyResponse,
    DashboardMachineProductionResponse,
    DashboardItemProductionResponse,
    DashboardMachineProductionSeriesResponse,
    DashboardMachineProductionSeriesFilterParams,
    DashboardMachineProductionSeriesDateRangeParams,
    SingleMachinePerformanceResponse,
    SingleMachinePerformanceFilterParams,
    SingleMachinePerformanceDateRangeParams,
    DashboardMachineEfficiencySummaryResponse,
    DashboardMachineCapacitySummaryResponse,
    DashboardMachineDowntimeSummaryResponse,
    DashboardMachineProductionSummaryResponse,
    DashboardMachineRuntimeSummaryResponse,
    SingleMachineKpiSummaryState,
    SingleMachineKpiFilterQueryParams,
    SingleMachineKpiDateRangeQueryParams,
} from '@/types/Dashboard';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';
import { getErrorStatus } from '@/utils/apiError';

export class DashboardService {
    private static rethrowValidationError(results: PromiseSettledResult<unknown>[]): void {
        for (const res of results) {
            if (res.status === 'rejected' && getErrorStatus(res.reason) === 400) {
                throw res.reason;
            }
        }
    }
    /**
     * Widget 1: Efficiency by Filter
     */
    static async getEfficiencyByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardEfficiencyResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardEfficiencyResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.EFFICIENCY_BY_FILTER,
            data: queryParams,
        });
        return response.result as DashboardEfficiencyResponse;
    }

    /**
     * Widget 1: Efficiency by Date Range
     */
    static async getEfficiencyByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardEfficiencyResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardEfficiencyResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.EFFICIENCY_BY_DATE_RANGE,
            data: queryParams,
        });
        return response.result as DashboardEfficiencyResponse;
    }

    /**
     * Widget 2: Downtime by Filter
     */
    static async getDowntimeByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardDowntimeResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardDowntimeResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.DOWNTIME_BY_FILTER,
            data: queryParams,
        });
        return response.result as DashboardDowntimeResponse;
    }

    /**
     * Widget 2: Downtime by Date Range
     */
    static async getDowntimeByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardDowntimeResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardDowntimeResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.DOWNTIME_BY_DATE_RANGE,
            data: queryParams,
        });
        return response.result as DashboardDowntimeResponse;
    }

    /**
     * Widget 5: Runtime by Filter
     */
    static async getRuntimeByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardRuntimeResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardRuntimeResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.RUNTIME_BY_FILTER,
            data: queryParams,
        });
        return response.result as DashboardRuntimeResponse;
    }

    /**
     * Widget 5: Runtime by Date Range
     */
    static async getRuntimeByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardRuntimeResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardRuntimeResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.RUNTIME_BY_DATE_RANGE,
            data: queryParams,
        });
        return response.result as DashboardRuntimeResponse;
    }

    /**
     * Widget 3 & 4: Production Summary by Filter
     */
    static async getProductionByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardProductionResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }
        const response = await NetworkService.requestJson<DashboardProductionResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_FILTER,
            data: queryParams,
        });
        return response.result as DashboardProductionResponse;
    }

    /**
     * Widget 3 & 4: Production Summary by Date Range
     */
    static async getProductionByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardProductionResponse> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }
        const response = await NetworkService.requestJson<DashboardProductionResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_DATE_RANGE,
            data: queryParams,
        });
        return response.result as DashboardProductionResponse;
    }

    /**
     * Chart 1: Efficiency by Machine (by Filter)
     */
    static async getMachineEfficiencyByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardMachineEfficiencyResponse[]> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineEfficiencyResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.EFFICIENCY_BY_MACHINE_BY_FILTER,
            data: queryParams,
        });
        return (response.result as DashboardMachineEfficiencyResponse[]) || [];
    }

    /**
     * Chart 1: Efficiency by Machine (by Date Range)
     */
    static async getMachineEfficiencyByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardMachineEfficiencyResponse[]> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineEfficiencyResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.EFFICIENCY_BY_MACHINE_BY_DATE_RANGE,
            data: queryParams,
        });
        return (response.result as DashboardMachineEfficiencyResponse[]) || [];
    }

    /**
     * Chart 2: Planned vs Actual Production by Machine (by Filter)
     */
    static async getMachineProductionByFilter(
        params: DashboardFilterQueryParams
    ): Promise<DashboardMachineProductionResponse[]> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }
        const response = await NetworkService.requestJson<DashboardMachineProductionResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_MACHINE_BY_FILTER,
            data: queryParams,
        });
        return (response.result as DashboardMachineProductionResponse[]) || [];
    }

    /**
     * Chart 2: Planned vs Actual Production by Machine (by Date Range)
     */
    static async getMachineProductionByDateRange(
        params: DashboardDateRangeQueryParams
    ): Promise<DashboardMachineProductionResponse[]> {
        const queryParams: Record<string, any> = {
            spaceId: params.spaceId,
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }
        const response = await NetworkService.requestJson<DashboardMachineProductionResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_MACHINE_BY_DATE_RANGE,
            data: queryParams,
        });
        return (response.result as DashboardMachineProductionResponse[]) || [];
    }

    /**
     * Chart 3: Planned vs Actual Production by Item / SKU (by Filter)
     */
    static async getItemProductionByFilter(params: {
        spaceId: number;
        filterId: number;
    }): Promise<DashboardItemProductionResponse[]> {
        const response = await NetworkService.requestJson<DashboardItemProductionResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_ITEM_BY_FILTER,
            data: {
                spaceId: params.spaceId,
                filterId: params.filterId,
            },
        });
        return (response.result as DashboardItemProductionResponse[]) || [];
    }

    /**
     * Chart 3: Planned vs Actual Production by Item / SKU (by Date Range)
     */
    static async getItemProductionByDateRange(params: {
        spaceId: number;
        startDate: string;
        endDate: string;
    }): Promise<DashboardItemProductionResponse[]> {
        const response = await NetworkService.requestJson<DashboardItemProductionResponse[]>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_ITEM_BY_DATE_RANGE,
            data: {
                spaceId: params.spaceId,
                startDate: params.startDate,
                endDate: params.endDate,
            },
        });
        return (response.result as DashboardItemProductionResponse[]) || [];
    }

    /**
     * Helper to fetch all 5 Dashboard KPI widgets in parallel
     */
    static async getOverviewKpis(params: {
        spaceId: number;
        mode: 'PRESET' | 'CUSTOM_RANGE';
        filterId?: number | null;
        shiftFilterId?: number | null;
        isShiftFilter?: boolean;
        startDate?: string;
        endDate?: string;
    }): Promise<{
        efficiency: DashboardEfficiencyResponse | null;
        downtime: DashboardDowntimeResponse | null;
        runtime: DashboardRuntimeResponse | null;
        production: DashboardProductionResponse | null;
    }> {
        const { spaceId, mode, filterId, shiftFilterId, isShiftFilter, startDate, endDate } =
            params;

        let efficiencyPromise: Promise<DashboardEfficiencyResponse>;
        let downtimePromise: Promise<DashboardDowntimeResponse>;
        let runtimePromise: Promise<DashboardRuntimeResponse>;
        let productionPromise: Promise<DashboardProductionResponse>;

        if (mode === 'CUSTOM_RANGE' && startDate && endDate) {
            efficiencyPromise = this.getEfficiencyByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
            downtimePromise = this.getDowntimeByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
            runtimePromise = this.getRuntimeByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
            productionPromise = this.getProductionByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
        } else if (filterId) {
            efficiencyPromise = this.getEfficiencyByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
            downtimePromise = this.getDowntimeByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
            runtimePromise = this.getRuntimeByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
            productionPromise = this.getProductionByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
        } else {
            return { efficiency: null, downtime: null, runtime: null, production: null };
        }

        const results = await Promise.allSettled([
            efficiencyPromise,
            downtimePromise,
            runtimePromise,
            productionPromise,
        ]);
        this.rethrowValidationError(results);
        const [effRes, downRes, runRes, prodRes] = results;

        return {
            efficiency: effRes.status === 'fulfilled' ? effRes.value : null,
            downtime: downRes.status === 'fulfilled' ? downRes.value : null,
            runtime: runRes.status === 'fulfilled' ? runRes.value : null,
            production: prodRes.status === 'fulfilled' ? prodRes.value : null,
        };
    }

    /**
     * Helper to fetch all 3 Dashboard Chart Visualizations in parallel
     */
    static async getDashboardCharts(params: {
        spaceId: number;
        mode: 'PRESET' | 'CUSTOM_RANGE';
        filterId?: number | null;
        shiftFilterId?: number | null;
        isShiftFilter?: boolean;
        startDate?: string;
        endDate?: string;
    }): Promise<{
        machineEfficiency: DashboardMachineEfficiencyResponse[] | null;
        machineProduction: DashboardMachineProductionResponse[] | null;
        itemProduction: DashboardItemProductionResponse[] | null;
    }> {
        const { spaceId, mode, filterId, shiftFilterId, isShiftFilter, startDate, endDate } =
            params;

        let machineEffPromise: Promise<DashboardMachineEfficiencyResponse[]>;
        let machineProdPromise: Promise<DashboardMachineProductionResponse[]>;
        let itemProdPromise: Promise<DashboardItemProductionResponse[]> | null = null;

        if (mode === 'CUSTOM_RANGE' && startDate && endDate) {
            machineEffPromise = this.getMachineEfficiencyByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
            machineProdPromise = this.getMachineProductionByDateRange({
                spaceId,
                startDate,
                endDate,
                filterId: isShiftFilter ? filterId : undefined,
            });
            if (!isShiftFilter && !shiftFilterId) {
                itemProdPromise = this.getItemProductionByDateRange({
                    spaceId,
                    startDate,
                    endDate,
                });
            }
        } else if (filterId) {
            machineEffPromise = this.getMachineEfficiencyByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
            machineProdPromise = this.getMachineProductionByFilter({
                spaceId,
                filterId,
                shiftFilterId,
            });
            if (!isShiftFilter && !shiftFilterId) {
                itemProdPromise = this.getItemProductionByFilter({
                    spaceId,
                    filterId,
                });
            }
        } else {
            return { machineEfficiency: null, machineProduction: null, itemProduction: null };
        }

        const results = await Promise.allSettled([
            machineEffPromise,
            machineProdPromise,
            itemProdPromise ?? Promise.resolve([]),
        ]);
        this.rethrowValidationError(results);
        const [machineEffRes, machineProdRes, itemProdRes] = results;

        return {
            machineEfficiency: machineEffRes.status === 'fulfilled' ? machineEffRes.value : null,
            machineProduction: machineProdRes.status === 'fulfilled' ? machineProdRes.value : null,
            itemProduction:
                itemProdRes.status === 'fulfilled' && itemProdPromise ? itemProdRes.value : null,
        };
    }

    /**
     * Machine Production Series: By Filter
     */
    static async getMachineProductionSeriesByFilter(
        params: DashboardMachineProductionSeriesFilterParams
    ): Promise<DashboardMachineProductionSeriesResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineProductionSeriesResponse>(
            {
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_MACHINE_SERIES_BY_FILTER(params.machineId),
                data: queryParams,
            }
        );
        return response.result as DashboardMachineProductionSeriesResponse;
    }

    /**
     * Machine Production Series: By Date Range
     */
    static async getMachineProductionSeriesByDateRange(
        params: DashboardMachineProductionSeriesDateRangeParams
    ): Promise<DashboardMachineProductionSeriesResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineProductionSeriesResponse>(
            {
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.PRODUCTION_BY_MACHINE_SERIES_BY_DATE_RANGE(
                    params.machineId
                ),
                data: queryParams,
            }
        );
        return response.result as DashboardMachineProductionSeriesResponse;
    }

    /**
     * Single Machine Performance Report: By Filter (§7)
     */
    static async getSingleMachinePerformanceByFilter(
        params: SingleMachinePerformanceFilterParams
    ): Promise<SingleMachinePerformanceResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<SingleMachinePerformanceResponse>({
            method: 'GET',
            url: ENDPOINTS.SPACES.MONITORING.PERFORMANCE_REPORT_BY_MACHINE_BY_FILTER(
                params.machineId
            ),
            data: queryParams,
        });
        return response.result as SingleMachinePerformanceResponse;
    }

    /**
     * Single Machine Performance Report: By Date Range (§7)
     */
    static async getSingleMachinePerformanceByDateRange(
        params: SingleMachinePerformanceDateRangeParams
    ): Promise<SingleMachinePerformanceResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<SingleMachinePerformanceResponse>({
            method: 'GET',
            url: ENDPOINTS.SPACES.MONITORING.PERFORMANCE_REPORT_BY_MACHINE_BY_DATE_RANGE(
                params.machineId
            ),
            data: queryParams,
        });
        return response.result as SingleMachinePerformanceResponse;
    }

    // =========================================================================
    // Single Machine KPI Summary Widgets (DASHBOARD_KPI_WIDGETS_SINGLE_MACHINE.md)
    // =========================================================================

    /**
     * Single Machine Widget 1: Efficiency by Filter
     */
    static async getSingleMachineEfficiencyByFilter(
        params: SingleMachineKpiFilterQueryParams
    ): Promise<DashboardMachineEfficiencySummaryResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response =
            await NetworkService.requestJson<DashboardMachineEfficiencySummaryResponse>({
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.EFFICIENCY_FOR_MACHINE_BY_FILTER(params.machineId),
                data: queryParams,
            });
        return response.result as DashboardMachineEfficiencySummaryResponse;
    }

    /**
     * Single Machine Widget 1: Efficiency by Date Range
     */
    static async getSingleMachineEfficiencyByDateRange(
        params: SingleMachineKpiDateRangeQueryParams
    ): Promise<DashboardMachineEfficiencySummaryResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response =
            await NetworkService.requestJson<DashboardMachineEfficiencySummaryResponse>({
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.EFFICIENCY_FOR_MACHINE_BY_DATE_RANGE(params.machineId),
                data: queryParams,
            });
        return response.result as DashboardMachineEfficiencySummaryResponse;
    }

    /**
     * Single Machine Widget 2: Capacity by Filter
     */
    static async getSingleMachineCapacityByFilter(
        params: SingleMachineKpiFilterQueryParams
    ): Promise<DashboardMachineCapacitySummaryResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineCapacitySummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.CAPACITY_FOR_MACHINE_BY_FILTER(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineCapacitySummaryResponse;
    }

    /**
     * Single Machine Widget 2: Capacity by Date Range
     */
    static async getSingleMachineCapacityByDateRange(
        params: SingleMachineKpiDateRangeQueryParams
    ): Promise<DashboardMachineCapacitySummaryResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineCapacitySummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.CAPACITY_FOR_MACHINE_BY_DATE_RANGE(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineCapacitySummaryResponse;
    }

    /**
     * Single Machine Widget 3: Downtime by Filter
     */
    static async getSingleMachineDowntimeByFilter(
        params: SingleMachineKpiFilterQueryParams
    ): Promise<DashboardMachineDowntimeSummaryResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineDowntimeSummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.DOWNTIME_FOR_MACHINE_BY_FILTER(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineDowntimeSummaryResponse;
    }

    /**
     * Single Machine Widget 3: Downtime by Date Range
     */
    static async getSingleMachineDowntimeByDateRange(
        params: SingleMachineKpiDateRangeQueryParams
    ): Promise<DashboardMachineDowntimeSummaryResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineDowntimeSummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.DOWNTIME_FOR_MACHINE_BY_DATE_RANGE(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineDowntimeSummaryResponse;
    }

    /**
     * Single Machine Widget 4+5: Production by Filter
     */
    static async getSingleMachineProductionByFilter(
        params: SingleMachineKpiFilterQueryParams
    ): Promise<DashboardMachineProductionSummaryResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }
        const response =
            await NetworkService.requestJson<DashboardMachineProductionSummaryResponse>({
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.PRODUCTION_FOR_MACHINE_BY_FILTER(params.machineId),
                data: queryParams,
            });
        return response.result as DashboardMachineProductionSummaryResponse;
    }

    /**
     * Single Machine Widget 4+5: Production by Date Range
     */
    static async getSingleMachineProductionByDateRange(
        params: SingleMachineKpiDateRangeQueryParams
    ): Promise<DashboardMachineProductionSummaryResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }
        const response =
            await NetworkService.requestJson<DashboardMachineProductionSummaryResponse>({
                method: 'GET',
                url: ENDPOINTS.DASHBOARD.PRODUCTION_FOR_MACHINE_BY_DATE_RANGE(params.machineId),
                data: queryParams,
            });
        return response.result as DashboardMachineProductionSummaryResponse;
    }

    /**
     * Single Machine Widget 6: Runtime by Filter
     */
    static async getSingleMachineRuntimeByFilter(
        params: SingleMachineKpiFilterQueryParams
    ): Promise<DashboardMachineRuntimeSummaryResponse> {
        const queryParams: Record<string, any> = {
            filterId: params.filterId,
        };
        if (params.shiftFilterId != null) {
            queryParams.shiftFilterId = params.shiftFilterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineRuntimeSummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.RUNTIME_FOR_MACHINE_BY_FILTER(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineRuntimeSummaryResponse;
    }

    /**
     * Single Machine Widget 6: Runtime by Date Range
     */
    static async getSingleMachineRuntimeByDateRange(
        params: SingleMachineKpiDateRangeQueryParams
    ): Promise<DashboardMachineRuntimeSummaryResponse> {
        const queryParams: Record<string, any> = {
            startDate: params.startDate,
            endDate: params.endDate,
        };
        if (params.filterId != null) {
            queryParams.filterId = params.filterId;
        }

        const response = await NetworkService.requestJson<DashboardMachineRuntimeSummaryResponse>({
            method: 'GET',
            url: ENDPOINTS.DASHBOARD.RUNTIME_FOR_MACHINE_BY_DATE_RANGE(params.machineId),
            data: queryParams,
        });
        return response.result as DashboardMachineRuntimeSummaryResponse;
    }

    /**
     * Single Machine Overview KPI Coordinator: Fetches all 5 single-machine KPI widgets in parallel
     */
    static async getSingleMachineOverviewKpis(params: {
        machineId: string;
        mode: 'PRESET' | 'CUSTOM_RANGE';
        filterId?: number | null;
        shiftFilterId?: number | null;
        isShiftFilter?: boolean;
        startDate?: string;
        endDate?: string;
    }): Promise<SingleMachineKpiSummaryState> {
        const { machineId, mode, filterId, shiftFilterId, isShiftFilter, startDate, endDate } =
            params;

        let efficiencyPromise: Promise<DashboardMachineEfficiencySummaryResponse>;
        let capacityPromise: Promise<DashboardMachineCapacitySummaryResponse>;
        let downtimePromise: Promise<DashboardMachineDowntimeSummaryResponse>;
        let runtimePromise: Promise<DashboardMachineRuntimeSummaryResponse>;
        let productionPromise: Promise<DashboardMachineProductionSummaryResponse> | null = null;

        if (mode === 'CUSTOM_RANGE' && startDate && endDate) {
            const shiftFilter = isShiftFilter
                ? (filterId ?? undefined)
                : (shiftFilterId ?? undefined);

            efficiencyPromise = this.getSingleMachineEfficiencyByDateRange({
                machineId,
                startDate,
                endDate,
                filterId: shiftFilter,
            });
            capacityPromise = this.getSingleMachineCapacityByDateRange({
                machineId,
                startDate,
                endDate,
                filterId: shiftFilter,
            });
            downtimePromise = this.getSingleMachineDowntimeByDateRange({
                machineId,
                startDate,
                endDate,
                filterId: shiftFilter,
            });
            runtimePromise = this.getSingleMachineRuntimeByDateRange({
                machineId,
                startDate,
                endDate,
                filterId: shiftFilter,
            });
            productionPromise = this.getSingleMachineProductionByDateRange({
                machineId,
                startDate,
                endDate,
                filterId: shiftFilter,
            });
        } else if (filterId) {
            efficiencyPromise = this.getSingleMachineEfficiencyByFilter({
                machineId,
                filterId,
                shiftFilterId,
            });
            capacityPromise = this.getSingleMachineCapacityByFilter({
                machineId,
                filterId,
                shiftFilterId,
            });
            downtimePromise = this.getSingleMachineDowntimeByFilter({
                machineId,
                filterId,
                shiftFilterId,
            });
            runtimePromise = this.getSingleMachineRuntimeByFilter({
                machineId,
                filterId,
                shiftFilterId,
            });
            productionPromise = this.getSingleMachineProductionByFilter({
                machineId,
                filterId,
                shiftFilterId,
            });
        } else {
            return {
                efficiency: null,
                capacity: null,
                downtime: null,
                production: null,
                runtime: null,
            };
        }

        const results = await Promise.allSettled([
            efficiencyPromise,
            capacityPromise,
            downtimePromise,
            runtimePromise,
            productionPromise ?? Promise.resolve(null as any),
        ]);
        this.rethrowValidationError(results);
        const [effRes, capRes, downRes, runRes, prodRes] = results;

        return {
            efficiency: effRes.status === 'fulfilled' ? effRes.value : null,
            capacity: capRes.status === 'fulfilled' ? capRes.value : null,
            downtime: downRes.status === 'fulfilled' ? downRes.value : null,
            runtime: runRes.status === 'fulfilled' ? runRes.value : null,
            production: prodRes.status === 'fulfilled' ? prodRes.value : null,
        };
    }
}
