'use client';

import React, { useEffect, useMemo } from 'react';
import { Form, Select } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { MoldService } from '@/services/MoldService';
import { moldQueryKeys } from '@/features/dashboard/production-plan/hooks/queryKeys';

export interface IncidentMoldSelectProps {
    id?: string;
    value?: string | null;
    onChange?: (value: string | null) => void;
    disabled?: boolean;
    currentMoldId?: string | null;
    currentMoldCode?: string | null;
}

export const IncidentMoldSelect: React.FC<IncidentMoldSelectProps> = ({
    id,
    value,
    onChange,
    disabled = false,
    currentMoldId,
    currentMoldCode,
}) => {
    const { t } = useTranslation();
    const { handleError } = useApiErrorHandler();
    const form = Form.useFormInstance();
    const errorType = Form.useWatch('errorType', form);
    const isMoldError = errorType === 'MOLD';

    const {
        data: molds,
        isLoading,
        error,
    } = useQuery({
        queryKey: moldQueryKeys.picking,
        queryFn: () => MoldService.getMoldsForPicking(),
        enabled: isMoldError,
    });

    useEffect(() => {
        if (error) handleError(error, { fallbackKey: 'errorManagement.modal.moldLoadError' });
    }, [error, handleError]);

    const options = useMemo(() => {
        const items = (molds ?? []).map((mold) => ({
            value: mold.moldId,
            label: `${mold.moldCode} — ${mold.moldName}`,
        }));
        if (currentMoldId && !items.some((item) => item.value === currentMoldId)) {
            items.unshift({ value: currentMoldId, label: currentMoldCode || currentMoldId });
        }
        return items;
    }, [molds, currentMoldId, currentMoldCode]);

    return (
        <Select
            id={id}
            value={value ?? undefined}
            onChange={(moldId) => onChange?.(moldId ?? null)}
            options={options}
            loading={isLoading}
            disabled={disabled || !isMoldError}
            placeholder={t('errorManagement.modal.moldPlaceholder')}
            allowClear
            showSearch={{ optionFilterProp: 'label' }}
        />
    );
};
