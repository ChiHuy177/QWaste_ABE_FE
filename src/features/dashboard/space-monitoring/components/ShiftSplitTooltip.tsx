'use client';

import React from 'react';
import { Flex, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { SpaceComputedStats, SpaceStatusSeconds } from '@/types/Space';
import { formatSeconds } from '@/utils/spaceStatsUtils';

interface ShiftSplitTooltipProps {
    stats: SpaceComputedStats;
    statusKeys?: (keyof SpaceStatusSeconds)[];
    summary?: string;
    children: React.ReactElement;
}

const ShiftSplitTooltip: React.FC<ShiftSplitTooltipProps> = ({
    stats,
    statusKeys,
    summary,
    children,
}) => {
    const { t } = useTranslation();

    if (!stats.hasShiftSplit || !statusKeys) return children;

    const sumSeconds = (source: SpaceStatusSeconds): number =>
        statusKeys.reduce((total, key) => total + source[key], 0);

    return (
        <Tooltip
            title={
                <Flex vertical>
                    {summary && <strong>{summary}</strong>}
                    <span>
                        {t('productionOverview.kpi.inShift')}:{' '}
                        {formatSeconds(sumSeconds(stats.inShiftSeconds))}
                    </span>
                    <span>
                        {t('productionOverview.kpi.unplanned')}:{' '}
                        {formatSeconds(sumSeconds(stats.outsideShiftSeconds))}
                    </span>
                </Flex>
            }
        >
            {children}
        </Tooltip>
    );
};

export default ShiftSplitTooltip;
