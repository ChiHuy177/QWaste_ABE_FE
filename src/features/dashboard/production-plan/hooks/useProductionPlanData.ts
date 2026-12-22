'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dayjs, { type Dayjs } from 'dayjs';
import { useAppDispatch, useAppSelector } from '@/stores/hook';
import { productionPlanActions } from '@/stores/ProductionPlanStore';
import type { ProductionPlanActiveView } from '@/stores/ProductionPlanStore';
import { ProductionPlanService } from '@/services/ProductionPlanService';
import { getTodayScheduleIndex, getWeekStart } from '../utils/dateUtils';
import { mapDailyGroups, mapWeeklyGroups, type RawPlanData } from '../utils/planMappers';
import { useCurrentBusinessDay } from './useCurrentBusinessDay';
import { useMachineOptions } from './useMachineOptions';
import { productionPlanQueryKeys } from './queryKeys';
import type { MachineGroupVM } from '../components/types';

export type { RawPlanData } from '../utils/planMappers';

const DATE_FORMAT = 'YYYY-MM-DD';
// BE phân trang theo máy (size mặc định 20) — lấy dư để render toàn bộ (G9).
const MACHINE_PAGE_SIZE = 100;

export interface ProductionPlanSummary {
    totalLines: number;
    totalProducts: number;
    dailyPieces: number;
    weeklyPieces: number;
}

export const useProductionPlanData = () => {
    const dispatch = useAppDispatch();
    const activeView = useAppSelector((state) => state.productionPlan.activeView);
    const pickedDateIso = useAppSelector((state) => state.productionPlan.selectedDate);
    const machineFilter = useAppSelector((state) => state.productionPlan.machineFilter);
    const modalState = useAppSelector((state) => state.productionPlan.modalState);
    const isEditing = useAppSelector(
        ({ productionPlan }) =>
            productionPlan.dirtyMachineIds.length > 0 ||
            productionPlan.modalState.open ||
            productionPlan.transferState.open
    );

    const { machineInfoMap, isLoading: isMachinesLoading } = useMachineOptions();

    const { businessDate, isLoading: isBusinessDayLoading } = useCurrentBusinessDay();
    const [defaultDateIso, setDefaultDateIso] = useState(businessDate);
    if (businessDate && businessDate !== defaultDateIso && !isEditing) {
        setDefaultDateIso(businessDate);
    }

    const selectedDateIso = pickedDateIso ?? defaultDateIso ?? dayjs().format(DATE_FORMAT);
    const isDateLoading = !pickedDateIso && isBusinessDayLoading;

    const selectedDate = useMemo(() => dayjs(selectedDateIso), [selectedDateIso]);
    const selectedDateValue = useMemo(() => selectedDate.toDate(), [selectedDate]);
    const todayIndex = useMemo(() => getTodayScheduleIndex(selectedDateValue), [selectedDateValue]);
    const weekStart = useMemo(() => getWeekStart(selectedDate), [selectedDate]);
    const isDailyView = activeView === 'daily';

    // queryFn chỉ fetch dữ liệu thô — enrich machineName/spaceName qua machineInfoMap được
    // tách sang useMemo bên dưới để không phải nhét Map vào queryKey (không serializable).
    const planQuery = useQuery({
        queryKey: isDailyView
            ? productionPlanQueryKeys.daily(selectedDate.format(DATE_FORMAT))
            : productionPlanQueryKeys.weekly(weekStart.format(DATE_FORMAT)),
        queryFn: async (): Promise<RawPlanData> => {
            if (isDailyView) {
                const page = await ProductionPlanService.getDailyProductionPlans({
                    date: selectedDate.format(DATE_FORMAT),
                    size: MACHINE_PAGE_SIZE,
                });
                return { kind: 'daily', content: page.content };
            }

            const page = await ProductionPlanService.getWeeklyProductionPlans({
                startDate: weekStart.format(DATE_FORMAT),
                endDate: weekStart.add(6, 'day').format(DATE_FORMAT),
                size: MACHINE_PAGE_SIZE,
            });
            return { kind: 'weekly', content: page.content };
        },
        enabled: !isMachinesLoading && !isDateLoading,
    });

    const queriedMachineGroups = useMemo<MachineGroupVM[]>(() => {
        if (!planQuery.data) return [];
        if (planQuery.data.kind === 'daily') {
            return mapDailyGroups(planQuery.data.content, machineInfoMap, todayIndex);
        }
        return mapWeeklyGroups(
            planQuery.data.content,
            machineInfoMap,
            weekStart.format(DATE_FORMAT)
        );
    }, [planQuery.data, machineInfoMap, todayIndex, weekStart]);

    const editPlanId =
        modalState.open && modalState.mode === 'edit' ? modalState.row.productionPlanId : undefined;

    // Chi tiết fresh từ GET /productionPlans/v1/{id} khi mở edit — PlanRowVM trong bảng
    // có thể lệch (đã fetch từ trước) và không có field note.
    const editDetailQuery = useQuery({
        queryKey: productionPlanQueryKeys.detail(editPlanId ?? ''),
        queryFn: () => ProductionPlanService.getProductionPlanById(editPlanId as string),
        enabled: !!editPlanId,
    });

    const machineGroups = queriedMachineGroups;
    const normalizedMachineFilter = machineFilter.trim().toLowerCase();

    const summary = useMemo<ProductionPlanSummary>(() => {
        const visibleGroups = machineGroups.filter(
            (group) =>
                group.products.length > 0 &&
                (!normalizedMachineFilter ||
                    group.machineCode.toLowerCase().includes(normalizedMachineFilter) ||
                    group.machineName.toLowerCase().includes(normalizedMachineFilter) ||
                    group.spaceName.toLowerCase().includes(normalizedMachineFilter))
        );

        let totalProducts = 0;
        let dailyPieces = 0;
        let weeklyPieces = 0;

        visibleGroups.forEach((group) => {
            group.products
                .filter((product) => !product.isDeleted)
                .forEach((product) => {
                    totalProducts += 1;
                    dailyPieces += product.schedule[todayIndex];
                    weeklyPieces += product.schedule.reduce((sum, qty) => sum + qty, 0);
                });
        });

        return { totalLines: visibleGroups.length, totalProducts, dailyPieces, weeklyPieces };
    }, [machineGroups, normalizedMachineFilter, todayIndex]);

    const setActiveView = (view: ProductionPlanActiveView) =>
        dispatch(productionPlanActions.setActiveView(view));
    const setSelectedDate = (date: Dayjs) =>
        dispatch(productionPlanActions.setSelectedDate(date.format(DATE_FORMAT)));
    const setMachineFilter = (value: string) =>
        dispatch(productionPlanActions.setMachineFilter(value));

    return {
        activeView,
        selectedDate,
        selectedDateValue,
        todayIndex,
        weekStart,
        machineFilter,
        machineGroups,
        isLoading: isDateLoading || planQuery.isLoading,
        editDetail: editDetailQuery.data ?? null,
        isFetchingEditDetail: editDetailQuery.isFetching,
        summary,
        setActiveView,
        setSelectedDate,
        setMachineFilter,
    };
};
