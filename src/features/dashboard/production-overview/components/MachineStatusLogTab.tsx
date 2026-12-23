'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Table, Tag } from 'antd';
import type { TableProps } from 'antd';
import { SyncOutlined } from '@ant-design/icons';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { MachineService } from '@/services/MachineService';
import { useAppSelector } from '@/stores/hook';
import type {
    MachineStatusLog,
    MachineStatusLogPeriod,
    MachineStatusLogSort,
} from '@/types/Machine';
import { getErrorStatus } from '@/utils/apiError';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = ['20', '50', '100'];
const SORT_DEFAULT: MachineStatusLogSort = 'startTime,desc';

export const machineStatusLogQueryKeys = {
    lists: ['machineStatusLogs', 'list'] as const,
    list: (
        machineId: string | null | undefined,
        period: MachineStatusLogPeriod | null,
        page: number,
        size: number,
        sort: MachineStatusLogSort
    ) => ['machineStatusLogs', 'list', machineId, period, page, size, sort] as const,
};

const formatDateTime = (value: string) => dayjs(value).format('DD/MM/YYYY HH:mm:ss');

interface MachineStatusLogTabProps {
    machineId?: string | null;
}

export const MachineStatusLogTab: React.FC<MachineStatusLogTabProps> = ({ machineId }) => {
    const { t } = useTranslation();
    const { handleError } = useApiErrorHandler();
    const timeFilterMode = useAppSelector((state) => state.productionOverview.timeFilterMode);
    const filterId = useAppSelector((state) => state.productionOverview.selectedTimePeriod);
    const shiftFilterId = useAppSelector((state) => state.productionOverview.selectedShiftFilterId);
    const startDate = useAppSelector((state) => state.productionOverview.selectedStartDate);
    const endDate = useAppSelector((state) => state.productionOverview.selectedEndDate);

    const period = useMemo<MachineStatusLogPeriod | null>(() => {
        if (timeFilterMode !== 'PRESET') return { startDate, endDate, filterId };
        return filterId ? { filterId, shiftFilterId } : null;
    }, [timeFilterMode, filterId, shiftFilterId, startDate, endDate]);

    const scope = JSON.stringify([machineId, period]);
    const [paging, setPaging] = useState({ scope, page: 0 });
    const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
    const [sort, setSort] = useState<MachineStatusLogSort>(SORT_DEFAULT);
    const page = paging.scope === scope ? paging.page : 0;

    const { data, error, isFetching } = useQuery({
        queryKey: machineStatusLogQueryKeys.list(machineId, period, page, size, sort),
        queryFn: () =>
            MachineService.getMachineStatusLogs({
                machineId: machineId as string,
                period: period as MachineStatusLogPeriod,
                page,
                size,
                sort,
            }),
        enabled: !!machineId && !!period,
        placeholderData: keepPreviousData,
        retry: false,
    });

    useEffect(() => {
        if (!error || getErrorStatus(error) === 403) return;
        handleError(error, {
            fallbackKey: 'productionOverview.statusLog.loadError',
            showServerMessageStatuses: [400, 404],
        });
    }, [error, handleError]);

    const columns = useMemo<TableProps<MachineStatusLog>['columns']>(
        () => [
            {
                title: t('productionOverview.statusLog.columns.status'),
                dataIndex: 'status',
                key: 'status',
                width: 140,
                render: (status: MachineStatusLog['status']) => (
                    <Tag color={status === 'ERROR' ? 'error' : 'warning'}>
                        {t(`productionOverview.statusLog.status.${status}`)}
                    </Tag>
                ),
            },
            {
                title: t('productionOverview.statusLog.columns.startTime'),
                dataIndex: 'startTime',
                key: 'startTime',
                width: 200,
                sorter: true,
                sortOrder: sort === 'startTime,asc' ? 'ascend' : 'descend',
                sortDirections: ['descend', 'ascend', 'descend'],
                render: formatDateTime,
            },
            {
                title: t('productionOverview.statusLog.columns.endTime'),
                dataIndex: 'endTime',
                key: 'endTime',
                width: 200,
                render: (endTime: string | null) =>
                    endTime ? (
                        formatDateTime(endTime)
                    ) : (
                        <Tag color="processing" icon={<SyncOutlined spin />}>
                            {t('productionOverview.statusLog.ongoing')}
                        </Tag>
                    ),
            },
        ],
        [t, sort]
    );

    const handleTableChange: TableProps<MachineStatusLog>['onChange'] = (
        pagination,
        _filters,
        sorter
    ) => {
        const nextSize = pagination.pageSize ?? size;
        const nextSort: MachineStatusLogSort =
            !Array.isArray(sorter) && sorter.order === 'ascend' ? 'startTime,asc' : SORT_DEFAULT;
        const isSameList = nextSize === size && nextSort === sort;
        setSize(nextSize);
        setSort(nextSort);
        setPaging({ scope, page: isSameList ? (pagination.current ?? 1) - 1 : 0 });
    };

    return (
        <Table<MachineStatusLog>
            bordered
            size="middle"
            rowKey={(log) => `${log.status}_${log.startTime}_${log.endTime}`}
            columns={columns}
            dataSource={data?.content}
            loading={isFetching}
            onChange={handleTableChange}
            scroll={{ x: 'max-content' }}
            pagination={{
                current: page + 1,
                pageSize: size,
                total: data?.totalElements ?? 0,
                showSizeChanger: true,
                pageSizeOptions: PAGE_SIZE_OPTIONS,
                placement: ['bottomCenter'],
                showTotal: (total) =>
                    t('productionOverview.statusLog.total', {
                        total,
                        page: page + 1,
                        totalPages: Math.max(data?.totalPages ?? 1, 1),
                    }),
            }}
        />
    );
};
