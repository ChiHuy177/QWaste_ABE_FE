import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockCreate = jest.fn();
const mockTranslation = { t: (key: string) => key, i18n: { language: 'vi' } };
const mockHandleError = jest.fn();

jest.mock('react-i18next', () => ({ useTranslation: () => mockTranslation }));
jest.mock('@/hooks/usePageTitle', () => ({ usePageTitle: jest.fn() }));
jest.mock('@/hooks/usePermissionCheck', () => ({
    usePermissionCheck: () => ({ checkPermission: () => true, checkPermissionSilent: () => true }),
}));
jest.mock('@/hooks/useApiErrorHandler', () => ({
    useApiErrorHandler: () => ({ handleError: mockHandleError }),
}));
jest.mock('@/contexts/AbilityContext', () => ({
    Can: ({ children }: { children: React.ReactNode }) => children,
    useAbility: () => ({ can: () => true }),
}));
jest.mock('@/components/shared/header/ResponsivePageHeader', () => ({
    __esModule: true,
    default: ({ rightContent }: { rightContent: React.ReactNode }) => <div>{rightContent}</div>,
}));
jest.mock('@/features/dashboard/categories/industryFilter', () => ({
    getIndustryFilterTableColumns: () => [],
    getIndustryFilterFormFields: jest.requireActual('../components/industryFilterFormConfig')
        .getIndustryFilterFormFields,
    ShiftBreaksContent: () => null,
}));
jest.mock('@/services/IndustryFilterService', () => ({
    IndustryFilterService: {
        getAllIndustryFilters: async () => [],
        createIndustryFilter: (...args: unknown[]) => mockCreate(...args),
    },
}));
jest.mock('@/services/ShiftPatternService', () => ({
    ShiftPatternService: {
        getShiftPatternsForPicking: async () => [
            { patternId: 2, patternCode: 'A', patternName: 'Mẫu A', default: true },
        ],
    },
}));

import IndustryFilterListPage from '@/app/(dashboard)/admin/categories/industryFilter/page';

const form = 'industryFilterManagement.form';

const openCreateForm = async () => {
    render(<IndustryFilterListPage />);
    fireEvent.click(
        screen.getAllByRole('button', { name: /industryFilterManagement.addIndustryFilter/ })[0]
    );
    const dialog = await screen.findByRole('dialog');
    const pattern = within(dialog).getByLabelText('workCalendar.modal.shiftPatternLabel');
    await waitFor(() => expect(pattern).toBeEnabled());
    return { dialog, pattern };
};

const submit = (dialog: HTMLElement) =>
    fireEvent.click(within(dialog).getByRole('button', { name: `${form}.buttons.create` }));

const fillForm = async (dialog: HTMLElement, pattern: HTMLElement) => {
    const setValue = (label: string, value: string) =>
        fireEvent.change(within(dialog).getByLabelText(`${form}.fields.${label}`), {
            target: { value },
        });
    setValue('displayNameEn', 'Shift 3');
    setValue('displayNameVi', 'Ca 3');

    fireEvent.mouseDown(pattern);
    fireEvent.click(await screen.findByTitle('Mẫu A'));

    for (const [placeholder, value] of [
        ['HH:mm A (e.g., 08:00 AM)', '22:00 PM'],
        ['HH:mm A (e.g., 05:00 PM)', '06:00 AM'],
    ]) {
        const input = within(dialog).getByPlaceholderText(placeholder);
        fireEvent.mouseDown(input);
        fireEvent.change(input, { target: { value } });
        fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13 });
        fireEvent.blur(input);
    }
};

describe('Tạo ca ở trang Danh mục ca', () => {
    beforeEach(() => {
        mockCreate.mockReset();
        mockHandleError.mockReset();
        jest.spyOn(console, 'error').mockImplementation(() => {});
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: () => ({
                matches: true,
                addListener: jest.fn(),
                removeListener: jest.fn(),
                addEventListener: jest.fn(),
                removeEventListener: jest.fn(),
            }),
        });
        global.MessageChannel = class {
            port1 = { onmessage: null as (() => void) | null };
            port2 = { postMessage: () => setTimeout(() => this.port1.onmessage?.(), 0) };
        } as unknown as typeof MessageChannel;
        global.ResizeObserver = class {
            observe() {}
            unobserve() {}
            disconnect() {}
        };
    });

    afterEach(() => jest.restoreAllMocks());

    it('không gửi khi chưa chọn mẫu ca', async () => {
        const { dialog } = await openCreateForm();

        submit(dialog);

        expect(
            (await within(dialog).findAllByText(`${form}.validation.required`)).length
        ).toBeGreaterThan(0);
        expect(mockCreate).not.toHaveBeenCalled();
    });

    it('gửi kèm loại ca và mẫu ca', async () => {
        mockCreate.mockResolvedValue({});
        const { dialog, pattern } = await openCreateForm();

        await fillForm(dialog, pattern);
        submit(dialog);

        await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
        expect(mockCreate.mock.calls[0][0]).toMatchObject({
            category: 'SHIFT',
            shiftPatternId: 2,
            displayNameEn: 'Shift 3',
            displayNameVi: 'Ca 3',
            startTime: '22:00',
            endTime: '06:00',
        });
    });

    it('lỗi 918 mở hộp thoại ca bị chồng và giữ nguyên form', async () => {
        mockCreate.mockRejectedValue({
            response: {
                status: 400,
                data: {
                    code: 918,
                    message: 'Giờ của ca này bị chồng',
                    result: {
                        conflictingFilterId: 21,
                        conflictingStartTime: '14:00',
                        conflictingEndTime: '22:00',
                    },
                },
            },
        });
        const { dialog, pattern } = await openCreateForm();

        await fillForm(dialog, pattern);
        submit(dialog);

        expect(await screen.findByText('Giờ của ca này bị chồng')).toBeInTheDocument();
        expect(dialog).toBeInTheDocument();
        expect(mockHandleError).not.toHaveBeenCalled();
    });
});
