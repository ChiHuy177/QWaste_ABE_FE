'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { UtilsService } from '@/services/UtilsService';
import { businessDayQueryKeys } from './queryKeys';

export const CLOCK_SKEW_RETRY_MS = 30_000;

export const useCurrentBusinessDay = () => {
    const { handleError } = useApiErrorHandler();

    const query = useQuery({
        queryKey: businessDayQueryKeys.current,
        queryFn: () => UtilsService.getCurrentBusinessDay(),
        staleTime: Infinity,
        refetchOnMount: 'always',
    });

    const { data, dataUpdatedAt, error, refetch } = query;
    const endTime = data?.endTime;

    useEffect(() => {
        if (!endTime) return;
        const untilEnd = new Date(endTime).getTime() - Date.now();
        const delay = untilEnd > 0 ? untilEnd : CLOCK_SKEW_RETRY_MS;
        const timer = window.setTimeout(() => {
            refetch();
        }, delay);
        return () => window.clearTimeout(timer);
    }, [endTime, dataUpdatedAt, refetch]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                refetch();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [refetch]);

    useEffect(() => {
        if (error) {
            handleError(error, {
                fallbackKey: 'productionPlan.monitor.businessDayError',
                showServerMessageStatuses: [404],
            });
        }
    }, [error, handleError]);

    return {
        businessDate: data?.businessDate,
        isLoading: query.isLoading,
    };
};
