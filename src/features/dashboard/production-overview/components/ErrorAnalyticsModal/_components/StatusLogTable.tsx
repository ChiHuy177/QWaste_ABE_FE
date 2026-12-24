import React, { useMemo } from 'react';
import { Table, Tag } from 'antd';
import type { TableProps } from 'antd';
import { SyncOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import type { DowntimeStatusLogItem } from '@/types/Downtime';
import { formatSecondsToDuration } from '../errorAnalyticsUtils';
import { DETAIL_PAGE_SIZE, type MachineDowntimeDetail } from '../useMachineDowntimeDetail';
import { TableEmptyState } from './TableEmptyState';

const formatDateTime = (value: string) => dayjs(value).format('DD/MM/YYYY HH:mm:ss');

export const StatusLogTable: React.FC<MachineDowntimeDetail['logs']> = ({
    data,
    loading,
    page,
    sort,
    onChange,
}) => {
    const { t } = useTranslation();

    const columns = useMemo<TableProps<DowntimeStatusLogItem>['columns']>(
        () => [
            {
                title: t('productionOverview.statusLog.columns.status'),
                dataIndex: 'status',
                key: 'status',
                width: 100,
                render: (status: DowntimeStatusLogItem['status']) => (
                    <Tag color="error">{t(`productionOverview.statusLog.status.${status}`)}</Tag>
                ),
            },
            {
                title: t('productionOverview.statusLog.columns.startTime'),
                dataIndex: 'startTime',
                key: 'startTime',
                width: 170,
                sorter: true,
                sortOrder: sort === 'startTime,asc' ? 'ascend' : 'descend',
                sortDirections: ['descend', 'ascend', 'descend'],
                render: formatDateTime,
            },
            {
                title: t('productionOverview.statusLog.columns.endTime'),
                dataIndex: 'endTime',
                key: 'endTime',
                width: 170,
                render: (endTime: string | null) =>
                    endTime ? (
                        formatDateTime(endTime)
                    ) : (
                        <Tag color="processing" icon={<SyncOutlined spin />}>
                            {t('productionOverview.statusLog.ongoing')}
                        </Tag>
                    ),
            },
            {
                title: t('productionOverview.downtimeModal.colLogDuration'),
                dataIndex: 'durationSeconds',
                key: 'durationSeconds',
                width: 110,
                render: (seconds: number) => formatSecondsToDuration(seconds),
            },
            {
                title: t('productionOverview.downtimeModal.colNote'),
                key: 'note',
                width: 260,
                render: (_: unknown, log: DowntimeStatusLogItem) => (
                    <>
                        {log.continuedFrom && (
                            <div>
                                {t('productionOverview.downtimeModal.continuedFrom', {
                                    time: formatDateTime(log.continuedFrom),
                                })}
                            </div>
                        )}
                        {log.continuedTo && (
                            <div>
                                {t('productionOverview.downtimeModal.continuedTo', {
                                    time: formatDateTime(log.continuedTo),
                                })}
                            </div>
                        )}
                        {log.ongoing && log.endTime && (
                            <div>{t('productionOverview.downtimeModal.continuedToNow')}</div>
                        )}
                    </>
                ),
            },
        ],
        [t, sort]
    );

    const handleChange: TableProps<DowntimeStatusLogItem>['onChange'] = (
        pagination,
        _filters,
        sorter
    ) =>
        onChange(
            (pagination.current ?? 1) - 1,
            !Array.isArray(sorter) && sorter.order === 'ascend' ? 'startTime,asc' : 'startTime,desc'
        );

    return (
        <Table<DowntimeStatusLogItem>
            size="small"
            sticky
            rowKey={(log) => `${log.startTime}_${log.endTime}`}
            columns={columns}
            dataSource={data?.content}
            loading={loading}
            onChange={handleChange}
            scroll={{ x: 'max-content' }}
            pagination={{
                current: page + 1,
                pageSize: DETAIL_PAGE_SIZE,
                total: data?.totalElements ?? 0,
                showSizeChanger: false,
                hideOnSinglePage: true,
                size: 'small',
                placement: ['bottomCenter'],
            }}
            locale={{
                emptyText: (
                    <TableEmptyState text={t('productionOverview.downtimeModal.noStatusLogs')} />
                ),
            }}
        />
    );
};
