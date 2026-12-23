'use client';

import React, { useMemo } from 'react';
import { Grid, Tag, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import {
    BarChartOutlined,
    ClockCircleOutlined,
    DashboardOutlined,
    FallOutlined,
    InboxOutlined,
    RiseOutlined,
} from '@ant-design/icons';
import { KpiSummaryData, KpiTimeSplit } from '@/types/ProductionOverview';
import {
    KpiHeroCard,
    KpiSplitItem,
    KpiStatusLevel,
    KpiTile,
    KpiTone,
    KpiValuePart,
} from './KpiTile';

interface KpiCardsSectionProps {
    data: KpiSummaryData;
    isMachineView?: boolean;
    machineCode?: string;
    onDowntimeClick?: () => void;
}

export const KpiCardsSection: React.FC<KpiCardsSectionProps> = React.memo(
    ({ data, isMachineView = false, machineCode: _machineCode, onDowntimeClick }) => {
        const { t } = useTranslation();
        const { token } = theme.useToken();
        const screens = Grid.useBreakpoint();

        const tones = useMemo<
            Record<'hero' | 'capacity' | 'downtime' | 'runtime' | 'production' | 'yield', KpiTone>
        >(
            () => ({
                hero: {
                    main: token.colorSuccess,
                    border: token.colorSuccessBorder,
                    bg: token.colorSuccessBg,
                    text: token.colorSuccessText,
                },
                capacity: {
                    main: token.colorPrimary,
                    border: token.colorPrimaryBorder,
                    bg: token.colorPrimaryBg,
                    text: token.colorPrimaryText,
                },
                downtime: {
                    main: token.colorError,
                    border: token.colorErrorBorder,
                    bg: token.colorErrorBg,
                    text: token.colorErrorText,
                },
                runtime: {
                    main: token.colorInfo,
                    border: token.colorInfoBorder,
                    bg: token.colorInfoBg,
                    text: token.colorInfoText,
                },
                production: {
                    main: token.colorPrimary,
                    border: token.colorPrimaryBorder,
                    bg: token.colorPrimaryBg,
                    text: token.colorPrimaryText,
                },
                yield: {
                    main: token.purple,
                    border: token.purple3,
                    bg: token.purple1,
                    text: token.purple8,
                },
            }),
            [token]
        );

        const hoursUnit = t('productionOverview.kpi.hours', 'giờ');
        const minutesUnit = t('productionOverview.kpi.minutes', 'phút');

        const durationParts = (totalMinutes: number): KpiValuePart[] => {
            const safeMinutes = Math.max(0, Math.round(totalMinutes));
            const hours = Math.floor(safeMinutes / 60);
            const minutes = safeMinutes % 60;
            if (hours === 0) return [{ value: `${minutes}`, unit: minutesUnit }];
            if (minutes === 0) return [{ value: hours.toLocaleString(), unit: hoursUnit }];
            return [
                { value: hours.toLocaleString(), unit: hoursUnit },
                { value: `${minutes}`, unit: minutesUnit },
            ];
        };

        const formatDuration = (totalMinutes: number) =>
            durationParts(totalMinutes)
                .map((part) => `${part.value} ${part.unit}`)
                .join(' ');

        const inShiftLabel = t('productionOverview.kpi.inShift');
        const inShiftHint = t('productionOverview.kpi.inShiftHint');

        const timeSplit = (split?: KpiTimeSplit): KpiSplitItem[] | undefined =>
            split && [
                {
                    key: 'inShift',
                    label: inShiftLabel,
                    value: formatDuration(split.inShiftMinutes),
                    hint: inShiftHint,
                },
                {
                    key: 'unplanned',
                    label: t('productionOverview.kpi.unplanned'),
                    value: formatDuration(split.unplannedMinutes),
                    hint: t('productionOverview.kpi.unplannedHint'),
                },
            ];

        const productionSplit: KpiSplitItem[] | undefined = data.productionSplit && [
            {
                key: 'inShift',
                label: inShiftLabel,
                value: data.productionSplit.inShift.toLocaleString(),
                hint: inShiftHint,
            },
            {
                key: 'outsideShift',
                label: t('productionOverview.kpi.outsideShift'),
                value: data.productionSplit.outsideShift.toLocaleString(),
                hint: t('productionOverview.kpi.unplannedHint'),
            },
        ];

        const totalCapacitySeconds =
            data.maxCapacitySeconds ?? data.maxCapacity?.seconds ?? data.maxCapacity?.current ?? 0;
        const capacityTotalMinutes = Math.round(totalCapacitySeconds / 60);

        const totalDowntimeMinutes = data.downtimeMinutes?.current ?? 0;

        const totalRuntimeSeconds = data.runtimeSeconds ?? (data.runtimeHours?.current ?? 0) * 3600;
        const runtimeTotalMinutes =
            data.runtimeMinutes?.current ?? Math.round(totalRuntimeSeconds / 60);

        const runtimeRateVsCapacity =
            totalCapacitySeconds > 0
                ? Math.min(100, Math.round((totalRuntimeSeconds / totalCapacitySeconds) * 100))
                : (data.actualCapacity?.rateVsMax ?? 0);
        const showCapacity = isMachineView && totalCapacitySeconds > 0;

        const renderDowntimeOverTarget = (totalMinutes: number) => {
            if (!totalMinutes || totalMinutes <= 0) {
                return t('productionOverview.kpi.withinLimit');
            }
            const h = Math.floor(totalMinutes / 60);
            const m = totalMinutes % 60;
            let formattedText = '';
            if (h > 0 && m > 0) {
                formattedText = `+${h.toLocaleString()} ${hoursUnit} ${m} ${minutesUnit} ${t('productionOverview.kpi.overTarget', 'vượt mục tiêu')}`;
            } else if (h > 0) {
                formattedText = `+${h.toLocaleString()} ${t('productionOverview.kpi.hoursOverTarget', 'giờ vượt mục tiêu')}`;
            } else {
                formattedText = `+${m} ${t('productionOverview.kpi.minutesOverTarget', 'phút vượt mục tiêu')}`;
            }
            return (
                <>
                    <FallOutlined /> {formattedText}
                </>
            );
        };

        const oeeValue = data.oee.current;
        const statusLevel: KpiStatusLevel =
            oeeValue !== null && oeeValue >= data.oee.target
                ? 'success'
                : oeeValue !== null && oeeValue >= 70
                  ? 'warning'
                  : 'error';

        const planTarget = data.actualProduction.target;
        const yieldValue = data.yieldRate.current;
        const yieldUnavailableReason =
            planTarget === null
                ? t('productionOverview.kpi.yieldNotApplicableShift')
                : t('productionOverview.kpi.noPlanYet');

        const wide = Boolean(screens.lg);
        const twoColumns = Boolean(screens.sm);

        const gridTemplateColumns = wide
            ? isMachineView
                ? 'minmax(0, 7fr) minmax(0, 5fr) repeat(2, minmax(0, 6fr))'
                : 'minmax(0, 10fr) repeat(2, minmax(0, 7fr))'
            : twoColumns
              ? 'repeat(2, minmax(0, 1fr))'
              : 'minmax(0, 1fr)';

        const tallCellStyle: React.CSSProperties = wide
            ? { gridRow: 'span 2' }
            : twoColumns
              ? { gridColumn: '1 / -1' }
              : {};

        return (
            <div
                style={{
                    display: 'grid',
                    gap: 16,
                    marginBottom: 16,
                    gridTemplateColumns,
                    gridAutoRows: wide ? 'minmax(0, 1fr)' : 'auto',
                }}
            >
                <div style={{ ...tallCellStyle, minHeight: wide ? undefined : 220 }}>
                    <KpiHeroCard
                        tone={tones.hero}
                        title={
                            isMachineView
                                ? t('productionOverview.kpi.operatingRate')
                                : t('productionOverview.kpi.overallPlantOee')
                        }
                        targetLabel={t('productionOverview.kpi.target', 'Mục tiêu')}
                        value={oeeValue}
                        emptyReason={
                            data.oee.noPlannedWorkingTime
                                ? t('productionOverview.kpi.noPlannedWorkingTime')
                                : undefined
                        }
                        valueSuffix={t('productionOverview.kpi.vsYesterday')}
                        delta={data.oee.yesterdayDiff}
                        target={data.oee.target}
                        statusLabel={data.oee.statusTag}
                        statusLevel={statusLevel}
                    />
                </div>

                {isMachineView && (
                    <div style={tallCellStyle}>
                        <KpiTile
                            tone={tones.capacity}
                            title={t('productionOverview.kpi.maxCapacity')}
                            icon={<DashboardOutlined />}
                            parts={durationParts(capacityTotalMinutes)}
                            progress={100}
                            footer={
                                <Tag
                                    color="blue"
                                    style={{
                                        margin: 0,
                                        fontWeight: 600,
                                        borderRadius: token.borderRadiusSM,
                                    }}
                                >
                                    {t('productionOverview.kpi.designBenchmark')}
                                </Tag>
                            }
                        />
                    </div>
                )}

                <KpiTile
                    tone={tones.downtime}
                    title={t('productionOverview.kpi.downtimeDuration')}
                    icon={<ClockCircleOutlined />}
                    parts={durationParts(totalDowntimeMinutes)}
                    split={timeSplit(data.downtimeSplit)}
                    footer={renderDowntimeOverTarget(data.downtimeMinutes.overTargetMinutes)}
                    onClick={onDowntimeClick}
                    ariaLabel={
                        onDowntimeClick ? t('productionOverview.kpi.viewErrorAnalytics') : undefined
                    }
                />

                <KpiTile
                    tone={tones.runtime}
                    title={t('productionOverview.kpi.actualOperating', 'VẬN HÀNH THỰC TẾ')}
                    icon={<DashboardOutlined />}
                    parts={durationParts(runtimeTotalMinutes)}
                    split={timeSplit(data.runtimeSplit)}
                    progress={showCapacity ? runtimeRateVsCapacity : null}
                    footer={
                        showCapacity ? (
                            <>
                                <RiseOutlined /> {runtimeRateVsCapacity}%{' '}
                                {t('productionOverview.kpi.vsMaxCapacity', 'so với tối đa')}
                            </>
                        ) : (
                            t('productionOverview.kpi.runtimeDesc', 'Thời gian máy chạy tích lũy')
                        )
                    }
                />

                <KpiTile
                    tone={tones.production}
                    title={t('productionOverview.kpi.actualProduction')}
                    icon={<BarChartOutlined />}
                    parts={[
                        {
                            value: data.actualProduction.current.toLocaleString(),
                            unit: data.actualProduction.unit,
                        },
                    ]}
                    split={productionSplit}
                    footer={`${t('productionOverview.kpi.planShort')}: ${
                        planTarget === null
                            ? '—'
                            : `${planTarget.toLocaleString()} ${data.actualProduction.unit}`
                    }`}
                />

                <KpiTile
                    tone={tones.yield}
                    title={t('productionOverview.kpi.yieldRate')}
                    icon={<InboxOutlined />}
                    parts={
                        yieldValue === null
                            ? [{ value: '—' }]
                            : [{ value: `${yieldValue}`, unit: '%' }]
                    }
                    muted={yieldValue === null}
                    progress={yieldValue}
                    footer={
                        yieldValue === null
                            ? yieldUnavailableReason
                            : t('productionOverview.kpi.vsPlan')
                    }
                />
            </div>
        );
    }
);

KpiCardsSection.displayName = 'KpiCardsSection';
