'use client';

import React, { useMemo } from 'react';
import { Table, Typography, Tag, theme } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CalendarOutlined, WarningOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { DowntimeMachineIncidentItem } from '@/types/Downtime';
import { formatIncidentTimeRange, formatMinutesToDuration } from '../errorAnalyticsUtils';
import { DETAIL_PAGE_SIZE, type MachineDowntimeDetail } from '../useMachineDowntimeDetail';
import { TableEmptyState } from './TableEmptyState';

const { Text } = Typography;

export type IncidentHistoryTableProps = MachineDowntimeDetail['incidents'] & { isMobile: boolean };

export const IncidentHistoryTable: React.FC<IncidentHistoryTableProps> = ({
    data,
    loading,
    page,
    onChange,
    isMobile,
}) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();

    // Columns definition for the Incident / Error Table
    const errorColumns: ColumnsType<DowntimeMachineIncidentItem> = useMemo(
        () => [
            {
                title: t('productionOverview.downtimeModal.colIncidentCode', 'Mã sự cố'),
                dataIndex: 'incidentCode',
                key: 'incidentCode',
                width: isMobile ? 115 : 135,
                render: (code: string) => (
                    <Text strong style={{ fontSize: 12.5, color: token.colorPrimary }}>
                        {code || '—'}
                    </Text>
                ),
            },
            {
                title: t('productionOverview.downtimeModal.colStart'),
                key: 'startTime',
                width: isMobile ? 150 : 175,
                render: (_: unknown, record: DowntimeMachineIncidentItem) => {
                    const { time, date, isOngoing } = formatIncidentTimeRange(
                        record.startTime,
                        record.endTime
                    );
                    return (
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 3,
                                minWidth: 0,
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CalendarOutlined
                                    style={{
                                        fontSize: 12,
                                        color: token.colorPrimary,
                                        flexShrink: 0,
                                    }}
                                />
                                <Text
                                    strong
                                    style={{
                                        fontSize: 12.5,
                                        color: token.colorTextHeading,
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {date || '—'}
                                </Text>
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    paddingLeft: 18,
                                }}
                            >
                                <Text
                                    type="secondary"
                                    style={{
                                        fontSize: 12,
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {time}
                                </Text>
                                {isOngoing && (
                                    <Tag
                                        color="error"
                                        bordered={false}
                                        style={{
                                            fontSize: 10.5,
                                            padding: '0 5px',
                                            borderRadius: 4,
                                            lineHeight: '16px',
                                            margin: 0,
                                            fontWeight: 600,
                                        }}
                                    >
                                        {t('productionOverview.downtimeModal.ongoing')}
                                    </Tag>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                title: t('productionOverview.downtimeModal.colRootCause'),
                dataIndex: 'rootCause',
                key: 'rootCause',
                ellipsis: true,
                render: (rootCause: string | null) => {
                    const isRecorded = Boolean(rootCause?.trim());
                    return (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                minWidth: 0,
                            }}
                        >
                            <WarningOutlined
                                style={{
                                    color: isRecorded
                                        ? token.colorError
                                        : token.colorTextQuaternary,
                                    fontSize: 13,
                                    flexShrink: 0,
                                }}
                            />
                            <Text
                                type={isRecorded ? undefined : 'secondary'}
                                style={{
                                    fontSize: 12.5,
                                    color: isRecorded ? token.colorText : token.colorTextTertiary,
                                }}
                                ellipsis={{
                                    tooltip:
                                        rootCause ||
                                        t('productionOverview.downtimeModal.unrecordedReason'),
                                }}
                            >
                                {rootCause ||
                                    t('productionOverview.downtimeModal.unrecordedReason')}
                            </Text>
                        </div>
                    );
                },
            },
            {
                title: t('productionOverview.downtimeModal.colDuration'),
                key: 'duration',
                align: 'right' as const,
                width: isMobile ? 85 : 95,
                render: (_: unknown, record: DowntimeMachineIncidentItem) => {
                    const durationText =
                        record.formattedDuration || formatMinutesToDuration(record.durationMinutes);
                    const isHighDuration = (record.durationMinutes || 0) >= 120;
                    return (
                        <Tag
                            color={isHighDuration ? 'error' : 'warning'}
                            style={{
                                margin: 0,
                                fontSize: 11,
                                borderRadius: 6,
                                fontWeight: 600,
                                padding: '0 6px',
                            }}
                        >
                            {durationText}
                        </Tag>
                    );
                },
            },
        ],
        [token, t, isMobile]
    );

    return (
        <Table<DowntimeMachineIncidentItem>
            size="small"
            sticky
            loading={loading}
            columns={errorColumns}
            dataSource={data?.content}
            rowKey={(record) =>
                record.incidentCode || `${record.startTime}_${record.durationMinutes}`
            }
            scroll={{ x: 500 }}
            pagination={{
                current: page + 1,
                pageSize: DETAIL_PAGE_SIZE,
                total: data?.totalElements ?? 0,
                onChange: (nextPage) => onChange(nextPage - 1),
                showSizeChanger: false,
                hideOnSinglePage: true,
                size: 'small',
                placement: ['bottomCenter'],
            }}
            locale={{
                emptyText: (
                    <TableEmptyState text={t('productionOverview.downtimeModal.noIncidents')} />
                ),
            }}
        />
    );
};
