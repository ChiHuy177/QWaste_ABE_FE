import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { resolveApiErrorText, type ApiErrorOptions } from '@/utils/apiError';

export type { ApiErrorOptions };

export const useApiErrorHandler = () => {
    const { t } = useTranslation();

    const handleError = useCallback(
        (error: unknown, options?: ApiErrorOptions) => {
            const text = resolveApiErrorText(error, options);
            toast.error('key' in text ? t(text.key) : text.message);
        },
        [t]
    );

    return { handleError };
};
