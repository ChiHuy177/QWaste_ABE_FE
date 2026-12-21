import type { QueryClient } from '@tanstack/react-query';
import type {
    ProductionPlanDailyMachineGroup,
    ProductionPlanMutationResponse,
} from '@/types/ProductionPlan';
import { applyPlanHasActiveChild, type RawPlanData } from '../utils/planMappers';
import { productionPlanQueryKeys } from './queryKeys';

export const syncPlanHasActiveChild = (
    queryClient: QueryClient,
    plan: Pick<ProductionPlanMutationResponse, 'productionPlanId' | 'hasActiveChild'>
) => {
    queryClient.setQueriesData<RawPlanData>(
        { queryKey: [...productionPlanQueryKeys.all, 'daily'] },
        (data) =>
            data?.kind === 'daily'
                ? { ...data, content: applyPlanHasActiveChild(data.content, plan) }
                : data
    );
    queryClient.setQueriesData<ProductionPlanDailyMachineGroup[]>(
        { queryKey: [...productionPlanQueryKeys.all, 'monitor', 'daily'] },
        (data) => (data ? applyPlanHasActiveChild(data, plan) : data)
    );
};
