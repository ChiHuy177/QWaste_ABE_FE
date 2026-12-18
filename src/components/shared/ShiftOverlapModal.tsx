'use client';

import { Alert, Button, Descriptions, Flex, Modal, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ShiftNextDayOverlap, ShiftOverlapError } from '@/types/ShiftOverlap';

interface ShiftOverlapModalProps {
    error: ShiftOverlapError | null;
    onClose: () => void;
}

const ShiftOverlapModal = ({ error, onClose }: ShiftOverlapModalProps) => {
    const { t } = useTranslation();

    const columns: ColumnsType<ShiftNextDayOverlap> = useMemo(
        () => [
            {
                title: t('shiftOverlap.date'),
                dataIndex: 'date',
                render: (date: string) => dayjs(date).format('DD/MM/YYYY'),
            },
            {
                title: t('shiftOverlap.shift'),
                key: 'shift',
                render: (_, record) => `${record.startTime} - ${record.endTime}`,
            },
            {
                title: t('shiftOverlap.shiftEndsAt'),
                dataIndex: 'shiftEndsAt',
                render: (value: string) => dayjs(value).format('DD/MM/YYYY HH:mm'),
            },
            {
                title: t('shiftOverlap.nextDayStartsAt'),
                dataIndex: 'nextDayStartsAt',
                render: (value: string) => dayjs(value).format('DD/MM/YYYY HH:mm'),
            },
        ],
        [t]
    );

    return (
        <Modal
            open={error !== null}
            onCancel={onClose}
            title={t('shiftOverlap.title')}
            width={{ xs: '95%', sm: 640 }}
            destroyOnHidden
            footer={
                <Button type="primary" onClick={onClose}>
                    {t('common.close')}
                </Button>
            }
        >
            {error && (
                <Flex vertical gap={16}>
                    <Alert type="error" showIcon title={error.message || t('common.error')} />
                    {error.conflictingShift && (
                        <Descriptions bordered size="small" column={1}>
                            <Descriptions.Item label={t('shiftOverlap.conflictingShift')}>
                                {error.conflictingShift.conflictingStartTime} -{' '}
                                {error.conflictingShift.conflictingEndTime}
                            </Descriptions.Item>
                        </Descriptions>
                    )}
                    {error.conflicts.length > 0 && (
                        <Table
                            rowKey="date"
                            size="small"
                            bordered
                            columns={columns}
                            dataSource={error.conflicts}
                            pagination={false}
                            scroll={{ x: 'max-content', y: 320 }}
                        />
                    )}
                </Flex>
            )}
        </Modal>
    );
};

export default ShiftOverlapModal;
