import axios from 'axios';

const toMessage = (value: unknown): string => {
    if (typeof value === 'string' && value.trim()) {
        return value;
    }

    return '';
};

const toMessages = (value: unknown): string => {
    if (!Array.isArray(value)) {
        return '';
    }

    return value
        .map((item) => {
            if (typeof item === 'string') {
                return item;
            }

            if (item && typeof item === 'object') {
                const record = item as Record<string, unknown>;
                return (
                    toMessage(record.message) ||
                    toMessage(record.error) ||
                    toMessage(record.defaultMessage)
                );
            }

            return '';
        })
        .filter(Boolean)
        .join('\n');
};

interface ApiErrorLike {
    response?: {
        data?: unknown;
        status?: number;
    };
    message?: string;
}

export const getApiErrorMessage = (error: unknown, fallback = ''): string => {
    const errorObject = error as ApiErrorLike;
    const errorData = errorObject?.response?.data as Record<string, unknown> | undefined;

    const apiMessage =
        toMessage(errorData?.message) ||
        toMessages(errorData?.errors) ||
        toMessage(errorData?.error) ||
        toMessage((errorData?.result as Record<string, unknown> | undefined)?.message) ||
        toMessages((errorData?.result as Record<string, unknown> | undefined)?.errors);

    return apiMessage || fallback || toMessage(errorObject?.message);
};

export const getApiErrorCode = (error: unknown): number | undefined => {
    const errorObject = error as ApiErrorLike;
    const errorData = errorObject?.response?.data as Record<string, unknown> | undefined;
    if (typeof errorData?.code === 'number') {
        return errorData.code;
    }
    return undefined;
};

export const getErrorStatus = (error: unknown): number | undefined => {
    return (error as ApiErrorLike)?.response?.status;
};

export const shouldUseServerMessage = (status?: number): boolean => {
    return status === 409;
};

export interface ApiErrorOptions {
    fallbackKey?: string;
    customMappings?: Record<number, string>;
    /** Ưu tiên hiện message trả về từ BE thay vì message chung theo status — dùng cho các API
     * mà lỗi validation cần thấy nguyên văn (vd /incident/*). */
    showServerMessageStatuses?: number[];
}

export type ApiErrorText = { message: string } | { key: string };

const STATUS_MESSAGE_KEYS: Record<number, string> = {
    400: 'common.server.badRequest',
    401: 'common.server.unauthorized',
    403: 'common.server.forbidden',
    404: 'common.server.notFound',
    429: 'common.server.rateLimit',
    500: 'common.server.serverError',
    502: 'common.errors.serverError',
    503: 'common.errors.serverError',
};

export const resolveApiErrorText = (error: unknown, options?: ApiErrorOptions): ApiErrorText => {
    const status = getErrorStatus(error);

    if (status && options?.customMappings?.[status]) {
        return { key: options.customMappings[status] };
    }

    const preferServerMessage =
        shouldUseServerMessage(status) ||
        (status !== undefined && options?.showServerMessageStatuses?.includes(status));

    if (preferServerMessage) {
        const message = getApiErrorMessage(error);
        if (message) return { message };
        return { key: status === 409 ? 'common.server.conflict' : 'common.server.badRequest' };
    }

    const statusKey = status === undefined ? undefined : STATUS_MESSAGE_KEYS[status];
    return { key: statusKey ?? (options?.fallbackKey || 'common.server.unknown') };
};

export const isRequestCancelled = (error: unknown): boolean => {
    return axios.isCancel(error);
};
