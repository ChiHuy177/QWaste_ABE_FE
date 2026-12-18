'use client';

import React from 'react';
import { Flex, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { SpaceComputedStats, SpaceStatusSeconds } from '@/types/Space';
import { formatSeconds } from '@/utils/spaceStatsUtils';

interface ShiftSplitTooltipProps {
    stats: SpaceComputedStats;
    statusKeys?: (keyof SpaceStatusSeconds)[];
    children: React.ReactElement;
}

const ShiftSplitTooltip: React.FC<ShiftSplitTooltipProps> = ({ stats, statusKeys, children }) => {
    const { t } = useTranslation();

    if (!stats.hasShiftSplit || !statusKeys) return children;

    const sumSeconds = (source: SpaceStatusSeconds): number =>
        statusKeys.reduce((total, key) => total + source[key], 0);

    return (
        <Tooltip
            title={
                <Flex vertical>
                    <span>
                        {t('factoryOverview.stats.inShift')}:{' '}
                        {formatSeconds(sumSeconds(stats.inShiftSeconds))}
                    </span>
                    <span>
                        {t('factoryOverview.stats.outsideShift')}:{' '}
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
