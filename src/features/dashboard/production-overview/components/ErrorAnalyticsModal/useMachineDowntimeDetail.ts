import { useEffect, useState } from 'react';
import { useQuery, type Query } from '@tanstack/react-query';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { DowntimeService } from '@/services/DowntimeService';
import type { DowntimePeriod } from '@/types/Downtime';
import type { MachineStatusLogSort } from '@/types/Machine';
import { getErrorStatus } from '@/utils/apiError';

export type DowntimeDetailTab = 'statusLogs' | 'incidents';

export const DETAIL_PAGE_SIZE = 10;
const DEFAULT_TAB: DowntimeDetailTab = 'statusLogs';
const DEFAULT_SORT: MachineStatusLogSort = 'startTime,desc';

/** Giữ dữ liệu trang trước khi lật trang, nhưng không giữ số của máy hoặc bộ lọc khác. */
const keepWithinScope =
    (scope: string) =>
    <T>(previous: T | undefined, query?: Pick<Query, 'queryKey'>): T | undefined =>
        JSON.stringify(query?.queryKey.slice(2, 4)) === scope ? previous : undefined;

interface UseMachineDowntimeDetailParams {
    isOpen: boolean;
    machineId: string | null;
    period: DowntimePeriod | null;
}

export const useMachineDowntimeDetail = ({
    isOpen,
    machineId,
    period,
}: UseMachineDowntimeDetailParams) => {
    const { handleError } = useApiErrorHandler();
    const scope = JSON.stringify([machineId, period]);
    const [activeTab, setActiveTab] = useState<DowntimeDetailTab>(DEFAULT_TAB);
    const [sort, setSort] = useState<MachineStatusLogSort>(DEFAULT_SORT);
    const [logPaging, setLogPaging] = useState({ scope, page: 0 });
    const [incidentPaging, setIncidentPaging] = useState({ scope, page: 0 });
    const logPage = logPaging.scope === scope ? logPaging.page : 0;
    const incidentPage = incidentPaging.scope === scope ? incidentPaging.page : 0;
    const canFetch = isOpen && !!machineId && !!period;

    useEffect(() => {
        if (isOpen) return;
        setActiveTab(DEFAULT_TAB);
        setSort(DEFAULT_SORT);
        setLogPaging({ scope: '', page: 0 });
        setIncidentPaging({ scope: '', page: 0 });
    }, [isOpen]);

    const logsQuery = useQuery({
        queryKey: ['downtime', 'statusLogs', machineId, period, logPage, sort],
        queryFn: () =>
            DowntimeService.getMachineStatusLogs({
                machineId: machineId as string,
                period: period as DowntimePeriod,
                page: logPage,
                size: DETAIL_PAGE_SIZE,
                sort,
            }),
        enabled: canFetch && activeTab === 'statusLogs',
        placeholderData: keepWithinScope(scope),
        staleTime: 0,
        retry: false,
    });

    const incidentsQuery = useQuery({
        queryKey: ['downtime', 'incidents', machineId, period, incidentPage],
        queryFn: () =>
            DowntimeService.getMachineIncidents({
                machineId: machineId as string,
                period: period as DowntimePeriod,
                page: incidentPage,
                size: DETAIL_PAGE_SIZE,
            }),
        enabled: canFetch && activeTab === 'incidents',
        placeholderData: keepWithinScope(scope),
        staleTime: 0,
        retry: false,
    });

    const [activeQuery, otherQuery] =
        activeTab === 'statusLogs' ? [logsQuery, incidentsQuery] : [incidentsQuery, logsQuery];
    const { error } = activeQuery;

    useEffect(() => {
        if (!isOpen || !error || getErrorStatus(error) === 403) return;
        handleError(error, {
            fallbackKey: 'productionOverview.downtimeModal.loadError',
            showServerMessageStatuses: [400, 404],
        });
    }, [isOpen, error, handleError]);

    return {
        activeTab,
        setActiveTab,
        machineInfo: activeQuery.data?.machineInfo ?? otherQuery.data?.machineInfo ?? null,
        logs: {
            data: logsQuery.data?.page,
            loading: logsQuery.isFetching,
            page: logPage,
            sort,
            onChange: (page: number, nextSort: MachineStatusLogSort) => {
                setSort(nextSort);
                setLogPaging({ scope, page: nextSort === sort ? page : 0 });
            },
        },
        incidents: {
            data: incidentsQuery.data?.page,
            loading: incidentsQuery.isFetching,
            page: incidentPage,
            onChange: (page: number) => setIncidentPaging({ scope, page }),
        },
    };
};

export type MachineDowntimeDetail = ReturnType<typeof useMachineDowntimeDetail>;
