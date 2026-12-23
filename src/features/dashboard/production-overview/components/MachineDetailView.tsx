'use client';

import React, { useMemo } from 'react';
import { Col, Row, Tabs } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAbility } from '@/contexts/AbilityContext';
import {
    DashboardMachineProductionSeriesResponse,
    SingleMachinePerformanceResponse,
    SingleMachineKpiSummaryState,
} from '@/types/Dashboard';
import { KpiSummaryData } from '@/types/ProductionOverview';
import { MachineDetailHeader } from './MachineDetailHeader';
import { KpiCardsSection } from './KpiCardsSection';
import { MachineOutputChart } from './MachineOutputChart';
import { MachinePerformanceChart } from './MachinePerformanceChart';
import { MachineStatusLogTab } from './MachineStatusLogTab';

export interface MachineListItem {
    machineId?: string;
    machineCode: string;
    machineName?: string;
}

interface MachineDetailViewProps {
    machineCode: string;
    machineId?: string | null;
    machineName?: string | null;
    machineList: MachineListItem[];
    productionSeries?: DashboardMachineProductionSeriesResponse | null;
    performanceSeries?: SingleMachinePerformanceResponse | null;
    singleMachineKpis?: SingleMachineKpiSummaryState | null;
    isLoadingSeries?: boolean;
    isLoadingPerformance?: boolean;
    isLoadingKpis?: boolean;
    subtitle?: string;
    onSelectMachine: (machineCode: string, machineId?: string) => void;
    onBack: () => void;
    onDowntimeClick?: () => void;
}

export const MachineDetailView: React.FC<MachineDetailViewProps> = React.memo(
    ({
        machineCode,
        machineId,
        machineName,
        machineList,
        productionSeries,
        performanceSeries,
        singleMachineKpis,
        isLoadingSeries = false,
        isLoadingPerformance = false,
        isLoadingKpis: _isLoadingKpis = false,
        subtitle,
        onSelectMachine,
        onBack,
        onDowntimeClick,
    }) => {
        const { t } = useTranslation();
        const canViewStatusLog = useAbility().can('view', 'machine_status_log');

        // Compute live KPI summary prioritizing dedicated single machine KPI endpoints
        const computedKpi = useMemo<KpiSummaryData>(() => {
            // Priority 1: Direct live KPI response from dedicated Single Machine endpoints
            if (
                singleMachineKpis &&
                (singleMachineKpis.efficiency ||
                    singleMachineKpis.capacity ||
                    singleMachineKpis.downtime ||
                    singleMachineKpis.production ||
                    singleMachineKpis.runtime)
            ) {
                const eff = singleMachineKpis.efficiency;
                const down = singleMachineKpis.downtime;
                const run = singleMachineKpis.runtime;
                const prod = singleMachineKpis.production;

                const oeeVal =
                    eff?.efficiencyPercentage != null
                        ? Number(eff.efficiencyPercentage.toFixed(1))
                        : null;
                const yesterdayDiffVal =
                    eff?.efficiencyDeltaPercentage != null
                        ? Number(eff.efficiencyDeltaPercentage.toFixed(1))
                        : null;

                const totalDowntimeSec = down?.downtimeSeconds ?? 0;
                const downtimeMins = Math.round(totalDowntimeSec / 60);
                const downtimeHoursVal = Number((totalDowntimeSec / 3600).toFixed(1));

                const totalRuntimeSec = run?.runtimeSeconds ?? 0;
                const runtimeMins = Math.round(totalRuntimeSec / 60);
                const runtimeHoursVal = Number((totalRuntimeSec / 3600).toFixed(1));

                const actualQty = prod?.actualQuantity ?? 0;
                const plannedQty = prod?.plannedQuantity ?? null;
                const yieldVal =
                    prod?.productionRatioPercentage != null
                        ? Number(prod.productionRatioPercentage.toFixed(1))
                        : null;

                const actualCap = runtimeHoursVal > 0 ? Math.round(actualQty / runtimeHoursVal) : 0;

                const cap = singleMachineKpis.capacity;
                const plannedWorkingSec = cap?.plannedWorkingSeconds ?? 0;
                const plannedWorkingHoursVal = Number((plannedWorkingSec / 3600).toFixed(1));
                const plannedCap =
                    plannedWorkingHoursVal > 0 && plannedQty != null && plannedQty > 0
                        ? Math.round(plannedQty / plannedWorkingHoursVal)
                        : 0;
                const rateVsMax =
                    plannedCap > 0
                        ? Math.min(100, Math.round((actualCap / plannedCap) * 100))
                        : plannedWorkingSec > 0 && totalRuntimeSec > 0
                          ? Math.min(100, Math.round((totalRuntimeSec / plannedWorkingSec) * 100))
                          : 0;

                const statusTag =
                    oeeVal === null
                        ? ''
                        : oeeVal >= 85
                          ? t('productionOverview.kpi.targetMet', 'Đạt mục tiêu (≥85%)')
                          : oeeVal >= 70
                            ? t('productionOverview.kpi.improveArea', 'Vùng cải thiện (70–84%)')
                            : t('productionOverview.kpi.needImprove', 'Cần cải thiện (<70%)');

                return {
                    oee: {
                        current: oeeVal,
                        target: 85.0,
                        yesterdayDiff: yesterdayDiffVal,
                        statusTag,
                        noPlannedWorkingTime: eff != null && oeeVal === null,
                    },
                    maxCapacity: {
                        current: plannedWorkingSec,
                        unit: 'h',
                        seconds: plannedWorkingSec,
                        hours: Math.floor(plannedWorkingSec / 3600),
                        minutes: Math.round((plannedWorkingSec % 3600) / 60),
                        target: plannedCap,
                    },
                    maxCapacitySeconds: plannedWorkingSec,
                    downtimeMinutes: {
                        current: downtimeMins,
                        overTargetMinutes: 0,
                    },
                    downtimeHours: {
                        current: downtimeHoursVal,
                        overTargetHours: 0,
                    },
                    runtimeSeconds: totalRuntimeSec,
                    runtimeMinutes: {
                        current: runtimeMins,
                    },
                    runtimeHours: {
                        current: runtimeHoursVal,
                    },
                    actualCapacity: {
                        current: actualCap,
                        unit: 'sp/h',
                        rateVsMax,
                    },
                    yieldRate: {
                        current: yieldVal,
                        targetText: t('productionOverview.kpi.vsPlan'),
                    },
                    actualProduction: {
                        current: actualQty,
                        target: plannedQty,
                        unit: t('productionOverview.machineDetail.pcs', 'sp'),
                    },
                    downtimeSplit: down
                        ? {
                              inShiftMinutes: Math.round(down.plannedDowntimeSeconds / 60),
                              unplannedMinutes: Math.round(down.unplannedDowntimeSeconds / 60),
                          }
                        : undefined,
                    runtimeSplit: run
                        ? {
                              inShiftMinutes: Math.round(run.plannedRuntimeSeconds / 60),
                              unplannedMinutes: Math.round(run.unplannedRuntimeSeconds / 60),
                          }
                        : undefined,
                    productionSplit: prod
                        ? {
                              inShift: prod.inShiftActualQuantity,
                              outsideShift: prod.outsideShiftActualQuantity,
                          }
                        : undefined,
                };
            }

            // Priority 2 (Fallback): Compute from performanceSeries buckets
            let totalPlannedWorkingSec = 0;
            let totalRuntimeSec = 0;
            let totalDowntimeSec = 0;
            let validEffSum = 0;
            let validEffCount = 0;

            if (performanceSeries?.buckets && performanceSeries.buckets.length > 0) {
                performanceSeries.buckets.forEach((b) => {
                    totalPlannedWorkingSec += b.plannedWorkingSeconds || 0;
                    totalRuntimeSec += b.runtimeSeconds || 0;
                    totalDowntimeSec += b.downtimeSeconds || 0;
                    if (b.efficiencyPercentage !== null && b.efficiencyPercentage !== undefined) {
                        validEffSum += b.efficiencyPercentage;
                        validEffCount += 1;
                    }
                });
            }

            const downtimeMins = Math.round(totalDowntimeSec / 60);
            const downtimeHoursVal = Number((totalDowntimeSec / 3600).toFixed(1));
            const runtimeMins = Math.round(totalRuntimeSec / 60);
            const runtimeHoursVal = Number((totalRuntimeSec / 3600).toFixed(1));

            let oeeVal: number | null = null;
            if (totalPlannedWorkingSec > 0) {
                oeeVal = Number(((totalRuntimeSec / totalPlannedWorkingSec) * 100).toFixed(1));
            } else if (validEffCount > 0) {
                oeeVal = Number((validEffSum / validEffCount).toFixed(1));
            }

            const statusTag =
                oeeVal === null
                    ? ''
                    : oeeVal >= 85
                      ? t('productionOverview.kpi.targetMet', 'Đạt mục tiêu (≥85%)')
                      : oeeVal >= 70
                        ? t('productionOverview.kpi.improveArea', 'Vùng cải thiện (70–84%)')
                        : t('productionOverview.kpi.needImprove', 'Cần cải thiện (<70%)');

            let totalPlannedQty = 0;
            let hasPlannedQty = false;
            let totalActualQty = 0;

            if (productionSeries?.buckets && productionSeries.buckets.length > 0) {
                productionSeries.buckets.forEach((b) => {
                    if (b.plannedQuantity !== null && b.plannedQuantity !== undefined) {
                        totalPlannedQty += b.plannedQuantity;
                        hasPlannedQty = true;
                    }
                    totalActualQty += b.actualQuantity || 0;
                });
            }

            const yieldVal =
                hasPlannedQty && totalPlannedQty > 0
                    ? Number(((totalActualQty / totalPlannedQty) * 100).toFixed(1))
                    : null;

            const actualCap =
                runtimeHoursVal > 0 ? Math.round(totalActualQty / runtimeHoursVal) : 0;
            const plannedWorkingHoursVal = Number((totalPlannedWorkingSec / 3600).toFixed(1));
            const plannedCap =
                plannedWorkingHoursVal > 0 && totalPlannedQty > 0
                    ? Math.round(totalPlannedQty / plannedWorkingHoursVal)
                    : 0;
            const rateVsMax =
                plannedCap > 0
                    ? Math.min(100, Math.round((actualCap / plannedCap) * 100))
                    : totalPlannedWorkingSec > 0 && totalRuntimeSec > 0
                      ? Math.min(100, Math.round((totalRuntimeSec / totalPlannedWorkingSec) * 100))
                      : 0;

            return {
                oee: {
                    current: oeeVal,
                    target: 85.0,
                    yesterdayDiff: null,
                    statusTag,
                },
                maxCapacity: {
                    current: totalPlannedWorkingSec,
                    unit: 'h',
                    seconds: totalPlannedWorkingSec,
                    hours: Math.floor(totalPlannedWorkingSec / 3600),
                    minutes: Math.round((totalPlannedWorkingSec % 3600) / 60),
                    target: plannedCap,
                },
                maxCapacitySeconds: totalPlannedWorkingSec,
                downtimeMinutes: {
                    current: downtimeMins,
                    overTargetMinutes: 0,
                },
                downtimeHours: {
                    current: downtimeHoursVal,
                    overTargetHours: 0,
                },
                runtimeSeconds: totalRuntimeSec,
                runtimeMinutes: {
                    current: runtimeMins,
                },
                runtimeHours: {
                    current: runtimeHoursVal,
                },
                actualCapacity: {
                    current: actualCap,
                    unit: 'sp/h',
                    rateVsMax,
                },
                yieldRate: {
                    current: yieldVal,
                    targetText: t('productionOverview.kpi.vsPlan'),
                },
                actualProduction: {
                    current: totalActualQty,
                    target: hasPlannedQty ? totalPlannedQty : null,
                    unit: t('productionOverview.machineDetail.pcs', 'sp'),
                },
            };
        }, [singleMachineKpis, performanceSeries, productionSeries, t]);

        // Active status from performance data or runtime
        const isRunning = useMemo(() => {
            if (singleMachineKpis?.runtime) {
                return (singleMachineKpis.runtime.runtimeSeconds ?? 0) > 0;
            }
            if (!performanceSeries?.buckets || performanceSeries.buckets.length === 0) {
                return false;
            }
            const lastBucket = performanceSeries.buckets[performanceSeries.buckets.length - 1];
            return (lastBucket?.runtimeSeconds ?? 0) > 0;
        }, [singleMachineKpis, performanceSeries]);

        const charts = (
            <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                    <MachineOutputChart
                        machineCode={machineCode}
                        machineName={machineName}
                        seriesData={productionSeries}
                        isLoading={isLoadingSeries}
                        subtitle={subtitle}
                    />
                </Col>
                <Col xs={24} lg={12}>
                    <MachinePerformanceChart
                        machineCode={machineCode}
                        machineName={machineName}
                        performanceData={performanceSeries}
                        isLoading={isLoadingPerformance}
                        subtitle={subtitle}
                    />
                </Col>
            </Row>
        );

        return (
            <div>
                {/* Isolated, memoized Machine Header & Switcher Bar */}
                <MachineDetailHeader
                    machineCode={machineCode}
                    machineName={machineName}
                    machineList={machineList}
                    isRunning={isRunning}
                    onSelectMachine={onSelectMachine}
                    onBack={onBack}
                />

                {/* 4 KPI Cards for this machine (computed dynamically from live data) */}
                <KpiCardsSection
                    data={computedKpi}
                    isMachineView={true}
                    machineCode={machineCode}
                    onDowntimeClick={onDowntimeClick}
                />

                {/* Charts Section: Timeline Output & Performance Operating Hours / Efficiency */}
                {canViewStatusLog ? (
                    <Tabs
                        items={[
                            {
                                key: 'overview',
                                label: t('productionOverview.statusLog.overviewTab'),
                                children: charts,
                            },
                            {
                                key: 'statusLog',
                                label: t('productionOverview.statusLog.tab'),
                                destroyOnHidden: true,
                                children: <MachineStatusLogTab machineId={machineId} />,
                            },
                        ]}
                    />
                ) : (
                    charts
                )}
            </div>
        );
    }
);

MachineDetailView.displayName = 'MachineDetailView';
